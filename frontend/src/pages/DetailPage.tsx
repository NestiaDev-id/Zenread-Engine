import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  Home, 
  Play, 
  Bookmark, 
  Plus, 
  Star, 
  BookOpen, 
  Users, 
  Search, 
  ArrowDownWideNarrow,
  Info as InfoIcon,
  ArrowUp
} from 'lucide-react'
import type { MediaItem, UserProfile, ContentChapter, SeriesDetailResponse } from '../types/app'
import { fetchSeriesChapters, fetchSeriesDetail } from '../lib/api'

function timeAgo(dateString: string | undefined): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return `${diffInSeconds} detik lalu`
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} menit lalu`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} jam lalu`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} hari lalu`
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} bln lalu`
  return `${Math.floor(diffInSeconds / 31536000)} tahun lalu`
}

interface DetailPageProps {
  item: MediaItem
  isDark: boolean
  profile: UserProfile
  sourceKey: string
  seriesRef: string
  onBack: () => void
  onHome: () => void
  onToggleWatchlist: (id: string) => void
  onRead: (id: string) => void
}

export function DetailPage({
  item,
  isDark,
  profile,
  sourceKey,
  seriesRef,
  onBack,
  onHome,
  onToggleWatchlist,
  onRead
}: DetailPageProps) {
  const [activeTab, setActiveTab] = useState<'chapters' | 'info' | 'novel'>('chapters')
  const [chapters, setChapters] = useState<ContentChapter[]>([])
  const [detail, setDetail] = useState<SeriesDetailResponse | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [loadingChapters, setLoadingChapters] = useState(false)
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isInWatchlist = profile.watchlist.includes(item.id)

  useEffect(() => {
    async function loadChapters() {
      setLoadingChapters(true)
      try {
        const [chaptersRes, detailRes] = await Promise.all([
          fetchSeriesChapters(seriesRef, sourceKey),
          fetchSeriesDetail(seriesRef, sourceKey).catch(() => null)
        ])
        setChapters(chaptersRes.chapters)
        if (detailRes) setDetail(detailRes)
      } catch (err) {
        console.error('Failed to load detail data:', err)
      } finally {
        setLoadingChapters(false)
      }
    }
    loadChapters()
  }, [seriesRef, sourceKey])

  const filteredChapters = useMemo(() => {
    let filtered = chapters.filter(c => 
      c.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    if (sortOrder === 'asc') {
      filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }))
    } else {
      filtered = [...filtered].sort((a, b) => b.title.localeCompare(a.title, undefined, { numeric: true }))
    }
    return filtered
  }, [chapters, searchQuery, sortOrder])

  return (
    <div className={`min-h-screen ${isDark ? 'bg-black text-white' : 'bg-white text-black'} relative`}>
      {/* Hero Section with Blur Background */}
      <div className="relative h-[550px] w-full overflow-hidden">
        {/* Blurred Background Image */}
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-110"
          style={{ 
            backgroundImage: `url(${detail?.backgroundImageUrl || detail?.coverImageUrl || item.backgroundImage || item.image})`,
            filter: 'blur(25px) brightness(0.4)'
          }}
        />
        
        {/* Chara Image (Optional) */}
        {(detail?.charaImageUrl || item.charaImage) && (
          <div 
            className="absolute right-0 bottom-0 z-10 w-full h-full bg-contain bg-right-bottom bg-no-repeat opacity-80"
            style={{ backgroundImage: `url(${detail?.charaImageUrl || item.charaImage})` }}
          />
        )}

        {/* Gradient Overlays */}
        <div className="absolute inset-0 z-10 bg-gradient-to-b from-transparent via-black/40 to-black" />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-black via-black/20 to-transparent" />

        {/* Top Navigation */}
        <div className="absolute top-6 left-6 right-6 z-30 flex justify-between items-center max-w-7xl mx-auto w-full px-4 md:px-12">
          <button 
            onClick={onBack}
            className="p-3 bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-md border border-white/10 transition-all active:scale-95"
          >
            <ArrowLeft size={24} className="text-white" />
          </button>
          <button 
            onClick={onHome}
            className="p-3 bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-md border border-white/10 transition-all active:scale-95"
          >
            <Home size={24} className="text-white" />
          </button>
        </div>

        {/* Main Info Header */}
        <div className="absolute bottom-0 left-0 right-0 z-20 px-4 md:px-12 pb-12 max-w-7xl mx-auto w-full flex flex-col md:flex-row gap-8 items-end">
          {/* Cover Image */}
          <div className="w-48 md:w-56 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border-2 border-white/10 flex-none group">
            <img src={detail?.coverImageUrl || item.image} alt={detail?.title || item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
          </div>

          {/* Title & Actions */}
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h1 className="text-4xl md:text-6xl font-black mb-2 leading-tight tracking-tighter drop-shadow-lg">
                {detail?.title || item.title}
              </h1>
              {detail?.alternativeTitles && detail.alternativeTitles.length > 0 && (
                <p className="text-sm md:text-base opacity-70 font-medium line-clamp-1 max-w-2xl">
                  {detail.alternativeTitles.join(' | ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button 
                onClick={() => chapters[0] && onRead(chapters[0].id)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-xl shadow-indigo-600/20 active:scale-95"
              >
                <Play fill="white" size={20} />
                Baca
              </button>
              
              <button 
                onClick={() => onToggleWatchlist(item.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-xl active:scale-95 ${
                  isInWatchlist 
                    ? 'bg-orange-400 text-white shadow-orange-500/20' 
                    : 'bg-white/10 text-white backdrop-blur-md hover:bg-white/20 border border-white/10'
                }`}
              >
                <Bookmark fill={isInWatchlist ? "white" : "none"} size={20} />
                {isInWatchlist ? 'Bookmarked' : 'Bookmark'}
              </button>

              <button className="flex items-center gap-2 p-3 bg-white/10 hover:bg-white/20 rounded-xl backdrop-blur-md border border-white/10 transition-all text-sm font-bold active:scale-95">
                <Plus size={20} />
                Tambah ke Readlist
              </button>

              {/* Stats */}
              {detail && (
                <div className="flex items-center gap-6 ml-auto md:ml-4 opacity-90">
                  {detail.rating && (
                    <div className="flex items-center gap-1.5">
                      <Star size={18} fill="#eab308" className="text-yellow-500" />
                      <span className="text-sm font-black">{detail.rating}</span>
                    </div>
                  )}
                  {detail.bookmarkCount && (
                    <div className="flex items-center gap-1.5">
                      <BookOpen size={18} className="text-cyan-400" />
                      <span className="text-sm font-black">{detail.bookmarkCount}</span>
                    </div>
                  )}
                  {detail.viewCount && (
                    <div className="flex items-center gap-1.5">
                      <Users size={18} className="text-gray-400" />
                      <span className="text-sm font-black">{detail.viewCount}</span>
                    </div>
                  )}
                  {detail.status && (
                    <div className="flexItems-center gap-1.5 px-2 py-1 bg-white/10 rounded font-bold text-xs uppercase tracking-wider">
                      {detail.status}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-12 py-10 flex flex-col gap-12">
        {/* Description & Metadata */}
        <div className="flex flex-col gap-8">
          <div className="relative">
            <p className={`text-base md:text-lg leading-relaxed opacity-70 ${isDescriptionExpanded ? '' : 'line-clamp-3'}`}>
              {detail?.description || item.description || "No description available yet."}
            </p>
            <button 
              onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
              className="text-indigo-400 hover:text-indigo-300 font-bold mt-2 text-sm uppercase tracking-widest block ml-auto"
            >
              {isDescriptionExpanded ? '... Read Less' : '... Read More'}
            </button>
          </div>

          <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
            {(detail?.genres || item.genre).length > 0 && (
              <div className="flex items-start gap-4">
                <span className="text-xs font-black uppercase tracking-widest opacity-40 mt-1.5 w-16 flex-none">Genre</span>
                <div className="flex flex-wrap gap-2">
                  {(detail?.genres || item.genre).map(g => (
                    <span key={g} className="px-3 py-1 bg-white/5 border border-white/5 rounded-lg text-xs font-bold hover:bg-white/10 transition-colors cursor-default">
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {detail?.author && (
              <div className="flex items-start gap-4">
                <span className="text-xs font-black uppercase tracking-widest opacity-40 mt-1.5 w-16 flex-none">Author</span>
                <div className="flex flex-wrap gap-2">
                  {detail.author.split(',').map(a => (
                    <span key={a.trim()} className="px-3 py-1 bg-white/5 border border-white/5 rounded-lg text-xs font-bold">{a.trim()}</span>
                  ))}
                </div>
              </div>
            )}

            {detail?.artist && detail.artist !== detail.author && (
              <div className="flex items-start gap-4">
                <span className="text-xs font-black uppercase tracking-widest opacity-40 mt-1.5 w-16 flex-none">Artist</span>
                <div className="flex flex-wrap gap-2">
                  {detail.artist.split(',').map(a => (
                    <span key={a.trim()} className="px-3 py-1 bg-white/5 border border-white/5 rounded-lg text-xs font-bold">{a.trim()}</span>
                  ))}
                </div>
              </div>
            )}

            {detail?.format && (
              <div className="flex items-start gap-4">
                <span className="text-xs font-black uppercase tracking-widest opacity-40 mt-1.5 w-16 flex-none">Format</span>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-white/5 border border-white/5 rounded-lg text-xs font-bold">{detail.format}</span>
                </div>
              </div>
            )}

            {detail?.type && (
              <div className="flex items-start gap-4">
                 <span className="text-xs font-black uppercase tracking-widest opacity-40 mt-1.5 w-16 flex-none">Type</span>
                 <div className="flex flex-wrap gap-2">
                   <span className="px-3 py-1 bg-indigo-600/20 border border-indigo-500/20 text-indigo-400 rounded-lg text-xs font-bold">{detail.type}</span>
                 </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabs & List Section */}
        <div className="flex flex-col gap-8">
          {/* Tabs Bar */}
          <div className="flex items-center gap-8 border-b border-white/10 pb-4">
            <button 
              onClick={() => setActiveTab('chapters')}
              className={`flex items-center gap-2 font-black uppercase tracking-widest text-sm transition-all relative ${
                activeTab === 'chapters' ? 'text-indigo-500' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <ArrowDownWideNarrow size={18} />
              chapters
              {activeTab === 'chapters' && (
                <motion.div layoutId="tab-underline" className="absolute -bottom-[17px] left-0 right-0 h-0.5 bg-indigo-500" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab('info')}
              className={`flex items-center gap-2 font-black uppercase tracking-widest text-sm transition-all relative ${
                activeTab === 'info' ? 'text-indigo-500' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <InfoIcon size={18} />
              info
              {activeTab === 'info' && (
                <motion.div layoutId="tab-underline" className="absolute -bottom-[17px] left-0 right-0 h-0.5 bg-indigo-500" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab('novel')}
              className={`flex items-center gap-2 font-black uppercase tracking-widest text-sm transition-all relative ${
                activeTab === 'novel' ? 'text-indigo-500' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <BookOpen size={18} />
              novel
              {activeTab === 'novel' && (
                <motion.div layoutId="tab-underline" className="absolute -bottom-[17px] left-0 right-0 h-0.5 bg-indigo-500" />
              )}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'chapters' && (
              <motion.div 
                key="chapters-tab"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-6"
              >
                {/* Search & Sort Controls */}
                <div className="flex items-center gap-4">
                  <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30 group-focus-within:opacity-100 group-focus-within:text-indigo-500 transition-all" size={20} />
                    <input 
                      type="text" 
                      placeholder="cari chapter, contoh: 69 atau 78"
                      className="w-full bg-white/5 border border-white/5 rounded-xl py-4 pl-12 pr-4 outline-none focus:border-indigo-500/50 transition-all font-medium"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                    className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-all active:scale-95"
                  >
                    <ArrowDownWideNarrow size={24} className={sortOrder === 'asc' ? 'rotate-180' : ''} />
                  </button>
                </div>

                {/* Chapter Grid */}
                {loadingChapters ? (
                  <div className="py-20 text-center opacity-40 italic">Loading chapters...</div>
                ) : filteredChapters.length === 0 ? (
                  <div className="py-20 text-center opacity-40 italic">No chapters found corresponding to your search.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredChapters.map((chapter) => (
                      <motion.div 
                        key={chapter.id}
                        layout
                        whileHover={{ scale: 1.02, x: 5 }}
                        onClick={() => onRead(chapter.id)}
                        className="flex gap-4 p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl cursor-pointer group transition-all"
                      >
                        <div className="w-24 h-24 rounded-xl overflow-hidden flex-none">
                          <img 
                            src={chapter.thumbnailUrl || item.image} 
                            alt={chapter.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-all" 
                          />
                        </div>
                        <div className="flex flex-col justify-center gap-1">
                          <h4 className="font-bold text-lg group-hover:text-indigo-400 transition-colors">
                            {chapter.title}
                          </h4>
                          <div className="flex items-center gap-2">
                            {chapter.createdAt ? (
                              <span className="text-xs opacity-60 font-medium">{timeAgo(chapter.createdAt)}</span>
                            ) : (
                              <span className="text-xs opacity-60 font-medium">Brt</span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'info' && (
              <motion.div 
                key="info-tab"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="py-12 text-center opacity-40 italic"
              >
                Detailed metadata and alternative titles would go here.
              </motion.div>
            )}

            {activeTab === 'novel' && (
              <motion.div 
                key="novel-tab"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="py-12 text-center opacity-40 italic"
              >
                Light novel adaptations would be displayed here if available.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 z-50 p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl shadow-2xl shadow-indigo-600/30 transition-colors active:scale-95"
            aria-label="Scroll to top"
          >
            <ArrowUp size={24} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
