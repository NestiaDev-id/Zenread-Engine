import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  ArrowUpDown,
  Calendar,
  Star,
  Plus,
  Check
} from 'lucide-react'
import type { MediaItem, UserProfile } from '../types/app'

interface ListPageProps {
  type: 'all' | 'anime' | 'manga'
  isDark: boolean
  onOpenDetail: (id: string) => void
  onToggleWatchlist: (id: string) => void
  profile: UserProfile
  data: MediaItem[]
  serverPage?: number
  serverTotalPages?: number
  onServerPageChange?: (page: number) => void
}

export function ListPage({
  type,
  isDark,
  onOpenDetail,
  onToggleWatchlist,
  profile,
  data,
  serverPage,
  serverTotalPages,
  onServerPageChange
}: ListPageProps) {
  const useServerPagination = serverPage !== undefined && serverTotalPages !== undefined && onServerPageChange !== undefined

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(useServerPagination ? data.length || 24 : 12)
  const [genreFilter, setGenreFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Ongoing' | 'Completed'>('All')
  const [yearRange, setYearRange] = useState<'All' | '2020+' | '2010-2019' | 'Before 2010'>('All')
  const [minRating, setMinRating] = useState<number>(0)
  const [sortBy, setSortBy] = useState<'title' | 'rating' | 'year'>('title')

  const allMedia = type === 'all' ? data : []
  const allGenres = ['All', ...Array.from(new Set(allMedia.flatMap((item) => item.genre)))]

  const filteredData = allMedia
    .filter((item) => {
      const matchesGenre = genreFilter === 'All' || item.genre.includes(genreFilter)
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter
      const matchesRating = parseFloat(item.rating) >= minRating
      const yearNum = parseInt(item.year, 10)
      let matchesYear = true
      if (yearRange === '2020+') matchesYear = yearNum >= 2020
      else if (yearRange === '2010-2019') matchesYear = yearNum >= 2010 && yearNum <= 2019
      else if (yearRange === 'Before 2010') matchesYear = yearNum < 2010
      return matchesGenre && matchesStatus && matchesRating && matchesYear
    })
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'rating') return parseFloat(b.rating) - parseFloat(a.rating)
      return parseInt(b.year, 10) - parseInt(a.year, 10)
    })

  const activePage = useServerPagination ? serverPage : currentPage
  const totalPages = useServerPagination ? serverTotalPages : Math.ceil(filteredData.length / itemsPerPage)
  const currentItems = useServerPagination ? filteredData : filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const getPaginationItems = (current: number, total: number) => {
    if (total <= 13) {
      return Array.from({ length: total }, (_, i) => i + 1)
    }
    if (current <= 6) {
      return [1, 2, 3, 4, 5, 6, 7, '...', total - 4, total - 3, total - 2, total - 1, total]
    } else if (current >= total - 5) {
      return [1, 2, 3, 4, 5, '...', total - 6, total - 5, total - 4, total - 3, total - 2, total - 1, total]
    } else {
      return [1, 2, 3, '...', current - 2, current - 1, current, current + 1, current + 2, '...', total - 2, total - 1, total]
    }
  }

  const handlePageChange = (page: number) => {
    if (useServerPagination) {
      onServerPageChange(page)
    } else {
      setCurrentPage(page)
    }
  }

  useEffect(() => {
    setCurrentPage(1)
  }, [genreFilter, statusFilter, yearRange, minRating, sortBy, type])

  return (
    <div className={`pt-24 min-h-screen px-4 md:px-12 pb-20 ${isDark ? 'bg-black text-white' : 'bg-gray-50 text-black'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-8 mb-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2">All Collection</h1>
              <p className="opacity-60 text-sm md:text-base">Showing {filteredData.length} items</p>
            </div>

            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${isDark ? 'border-white/10 bg-white/5' : 'border-black/10 bg-black/5'}`}>
              <ArrowUpDown size={18} className="opacity-60" />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'title' | 'rating' | 'year')} className="bg-transparent outline-none text-sm font-bold cursor-pointer">
                <option value="title" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Title</option>
                <option value="rating" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Top Rated</option>
                <option value="year" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Newest</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold opacity-40 px-1">Genre</span>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${isDark ? 'border-white/10 bg-zinc-900' : 'border-black/10 bg-white'}`}>
                <Filter size={14} className="opacity-60" />
                <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="bg-transparent outline-none text-xs font-bold cursor-pointer min-w-[100px]">
                  {allGenres.map((g) => (
                    <option key={g} value={g} className={isDark ? 'bg-zinc-900' : 'bg-white'}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold opacity-40 px-1">Status</span>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${isDark ? 'border-white/10 bg-zinc-900' : 'border-black/10 bg-white'}`}>
                <Clock size={14} className="opacity-60" />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Ongoing' | 'Completed')} className="bg-transparent outline-none text-xs font-bold cursor-pointer min-w-[100px]">
                  <option value="All" className={isDark ? 'bg-zinc-900' : 'bg-white'}>All Status</option>
                  <option value="Ongoing" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Ongoing</option>
                  <option value="Completed" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Completed</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold opacity-40 px-1">Year Range</span>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${isDark ? 'border-white/10 bg-zinc-900' : 'border-black/10 bg-white'}`}>
                <Calendar size={14} className="opacity-60" />
                <select value={yearRange} onChange={(e) => setYearRange(e.target.value as 'All' | '2020+' | '2010-2019' | 'Before 2010')} className="bg-transparent outline-none text-xs font-bold cursor-pointer min-w-[100px]">
                  <option value="All" className={isDark ? 'bg-zinc-900' : 'bg-white'}>All Years</option>
                  <option value="2020+" className={isDark ? 'bg-zinc-900' : 'bg-white'}>2020 - Present</option>
                  <option value="2010-2019" className={isDark ? 'bg-zinc-900' : 'bg-white'}>2010 - 2019</option>
                  <option value="Before 2010" className={isDark ? 'bg-zinc-900' : 'bg-white'}>Before 2010</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold opacity-40 px-1">Min Rating</span>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${isDark ? 'border-white/10 bg-zinc-900' : 'border-black/10 bg-white'}`}>
                <Star size={14} className="opacity-60 text-yellow-500" />
                <select value={minRating} onChange={(e) => setMinRating(parseFloat(e.target.value))} className="bg-transparent outline-none text-xs font-bold cursor-pointer min-w-[80px]">
                  <option value={0} className={isDark ? 'bg-zinc-900' : 'bg-white'}>Any</option>
                  <option value={8} className={isDark ? 'bg-zinc-900' : 'bg-white'}>8.0+</option>
                  <option value={8.5} className={isDark ? 'bg-zinc-900' : 'bg-white'}>8.5+</option>
                  <option value={9} className={isDark ? 'bg-zinc-900' : 'bg-white'}>9.0+</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => {
                setGenreFilter('All')
                setStatusFilter('All')
                setYearRange('All')
                setMinRating(0)
                setSortBy('title')
              }}
              className="mt-auto mb-1 text-[10px] font-bold uppercase tracking-widest text-red-600 hover:underline px-2"
            >
              Reset Filters
            </button>
          </div>
        </div>
      <main className="max-w-7xl mx-auto">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 md:gap-6 px-4 md:px-0">
          {filteredData.length === 0 ? (
            <div className="col-span-full py-20 text-center opacity-30">
              <p className="text-xl">No items match your filters.</p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
            {currentItems.map((item) => {
              const isInWatchlist = profile.watchlist.includes(item.id)
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05 }}
                  onClick={() => onOpenDetail(item.id)}
                  className="relative aspect-[2/3] rounded-xl overflow-hidden cursor-pointer group shadow-lg"
                >
                  <img src={item.image} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                  
                  <div className="absolute top-1.5 right-1.5 z-20">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleWatchlist(item.id)
                      }}
                      className={`p-1 rounded-full transition-colors ${isInWatchlist ? 'bg-red-600 text-white' : 'bg-black/40 text-white'}`}
                    >
                      {isInWatchlist ? <Check size={10} /> : <Plus size={10} />}
                    </button>
                  </div>

                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2.5">
                    <h4 className="text-white font-bold text-[10px] md:text-xs mb-1 line-clamp-2 leading-tight">{item.title}</h4>
                    <div className="flex items-center gap-1.5 text-[8px] md:text-[10px] text-white/80">
                      <span className="text-yellow-500 font-bold flex items-center gap-0.5">
                        <Star size={8} fill="currentColor" /> {item.rating}
                      </span>
                      <span>{item.year}</span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
            </AnimatePresence>
          )}
        </div>
        </main>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-16 mb-8">
            <button
              disabled={activePage === 1}
              onClick={() => handlePageChange(activePage - 1)}
              className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
                activePage === 1 
                  ? 'opacity-20 cursor-not-allowed bg-transparent border border-white/10' 
                  : isDark 
                    ? 'bg-[#3f3f46] text-white hover:bg-[#52525b]' 
                    : 'bg-gray-200 text-black hover:bg-gray-300'
              }`}
            >
              <ChevronLeft size={20} />
            </button>
            
            <div className="flex items-center gap-1.5">
              {getPaginationItems(activePage, totalPages).map((item, index) => {
                if (item === '...') {
                  return (
                    <span key={`ellipsis-${index}`} className="w-10 h-10 flex items-center justify-center text-white/50 px-1">
                      ...
                    </span>
                  )
                }
                const pageNum = item as number
                const isActive = activePage === pageNum
                return (
                  <button
                    key={`page-${pageNum}`}
                    onClick={() => handlePageChange(pageNum)}
                    className={`w-10 h-10 flex items-center justify-center rounded-lg font-medium transition-all ${
                      isActive 
                        ? 'bg-[#fcd34d] text-black shadow-md shadow-[#fcd34d]/20' 
                        : isDark 
                          ? 'bg-[#3f3f46] text-white hover:bg-[#52525b]' 
                          : 'bg-gray-200 text-black hover:bg-gray-300'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>

            <button
              disabled={activePage === totalPages}
              onClick={() => handlePageChange(activePage + 1)}
              className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
                activePage === totalPages 
                  ? 'opacity-20 cursor-not-allowed bg-transparent border border-white/10' 
                  : isDark 
                    ? 'bg-[#3f3f46] text-white hover:bg-[#52525b]' 
                    : 'bg-gray-200 text-black hover:bg-gray-300'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
