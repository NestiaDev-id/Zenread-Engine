import { useRef } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Star, Plus, Check, Play, BookOpen } from 'lucide-react'
import type { MediaItem, UserProfile } from '../types/app'

interface MediaRowProps {
  title: string
  data: MediaItem[]
  isDark: boolean
  profile: UserProfile
  onToggleWatchlist: (id: string) => void
  onOpenDetail: (id: string) => void
  onRead: (id: string) => void
}

export function MediaRow({
  title,
  data,
  isDark,
  profile,
  onToggleWatchlist,
  onOpenDetail,
  onRead
}: MediaRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current
      const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth
      rowRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' })
    }
  }

  return (
    <div className="py-8 group relative overflow-hidden">
      <h3 className={`px-4 md:px-12 text-xl md:text-2xl font-bold mb-4 ${isDark ? 'text-white' : 'text-black'}`}>{title}</h3>

      <div className="relative">
        <button onClick={() => scroll('left')} className="absolute left-0 top-0 bottom-0 z-10 w-12 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <ChevronLeft size={24} />
        </button>

        <div ref={rowRef} className="flex gap-4 overflow-x-auto no-scrollbar px-4 md:px-12 scroll-smooth">
          {data.map((item) => {
            const isInWatchlist = profile.watchlist.includes(item.id)
            return (
              <motion.div
                key={item.id}
                whileHover={{ scale: 1.05 }}
                className="relative flex-none w-40 sm:w-44 md:w-48 aspect-[2/3] rounded-2xl overflow-hidden cursor-pointer group/card shadow-xl"
                onClick={() => onOpenDetail(item.id)}
              >
                <img src={item.image} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-110" loading="lazy" />

                <div className="absolute top-2 right-2 z-20">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleWatchlist(item.id)
                    }}
                    className={`p-1.5 rounded-full transition-colors ${isInWatchlist ? 'bg-red-600 text-white' : 'bg-gray-500/50 text-white hover:bg-gray-500/80'}`}
                    title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                  >
                    {isInWatchlist ? <Check size={12} /> : <Plus size={12} />}
                  </button>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity flex flex-col justify-end p-3">
                  <h4 className="text-white font-bold text-xs md:text-sm mb-1 line-clamp-2">{item.title}</h4>
                  <div className="flex items-center gap-2 text-[10px] text-white/80 mb-2">
                    <span className="text-yellow-500 font-bold flex items-center gap-0.5">
                      <Star size={10} fill="currentColor" /> {item.rating}
                    </span>
                    <span>{item.year}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onRead(item.id)
                      }}
                      className="p-1.5 rounded-full bg-white text-black hover:bg-white/80 transition-colors"
                      title="Read"
                    >
                      <Play size={12} fill="black" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onRead(item.id)
                      }}
                      className={`p-1.5 rounded-full transition-colors ${profile.history.includes(item.id) ? 'bg-green-600 text-white' : 'bg-gray-500/50 text-white hover:bg-gray-500/80'}`}
                      title={profile.history.includes(item.id) ? 'Read' : 'Mark as Read'}
                    >
                      <BookOpen size={12} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        <button onClick={() => scroll('right')} className="absolute right-0 top-0 bottom-0 z-10 w-12 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <ChevronRight size={24} />
        </button>
      </div>
    </div>
  )
}
