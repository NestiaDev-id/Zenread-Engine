import { motion } from 'framer-motion'
import { X, Star, Play, Plus, Check, BookOpen } from 'lucide-react'
import type { MediaItem, UserProfile } from '../../types/app'

interface MediaDetailModalProps {
  item: MediaItem | null
  isOpen: boolean
  onClose: () => void
  isDark: boolean
  profile: UserProfile
  onToggleWatchlist: (id: string) => void
  onRead: (id: string) => void
}

export function MediaDetailModal({
  item,
  isOpen,
  onClose,
  isDark,
  profile,
  onToggleWatchlist,
  onRead
}: MediaDetailModalProps) {
  if (!isOpen || !item) return null

  const isInWatchlist = profile.watchlist.includes(item.id)
  const isRead = profile.history.includes(item.id)

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto no-scrollbar">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`relative w-full max-w-4xl rounded-2xl overflow-hidden ${isDark ? 'bg-zinc-900 text-white border border-white/10' : 'bg-white text-black shadow-2xl'}`}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
        >
          <X size={24} />
        </button>

        <div className="flex flex-col md:flex-row">
          <div className="w-full md:w-2/5 aspect-[2/3] relative">
            <img src={item.image} alt={item.title} className="w-full h-full object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent md:hidden" />
          </div>

          <div className="flex-1 p-6 md:p-10 flex flex-col gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-widest">manga</span>
                <div className="flex items-center gap-1 text-yellow-500">
                  <Star size={14} fill="currentColor" />
                  <span className="text-sm font-bold">{item.rating}</span>
                </div>
                <span className="text-sm opacity-60">{item.year}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black mb-4">{item.title}</h2>
              <div className="flex flex-wrap gap-2 mb-6">
                {item.genre.map((g) => (
                  <span key={g} className={`text-xs px-3 py-1 rounded-full ${isDark ? 'bg-white/10' : 'bg-black/5'}`}>
                    {g}
                  </span>
                ))}
              </div>
              <p className={`text-sm md:text-base leading-relaxed opacity-80 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{item.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-auto">
              <button
                onClick={() => {
                  onRead(item.id)
                  onClose()
                }}
                className="flex items-center gap-2 bg-red-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
              >
                <Play fill="white" size={20} />
                Read Now
              </button>

              <button
                onClick={() => onToggleWatchlist(item.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border-2 transition-all ${isInWatchlist ? 'bg-white text-black border-white' : `border-gray-500/30 hover:bg-gray-500/10 ${isDark ? 'text-white' : 'text-black'}`}`}
              >
                {isInWatchlist ? <Check size={20} /> : <Plus size={20} />}
                Watchlist
              </button>

              <button
                onClick={() => onRead(item.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border-2 transition-all ${isRead ? 'bg-green-600 text-white border-green-600' : `border-gray-500/30 hover:bg-gray-500/10 ${isDark ? 'text-white' : 'text-black'}`}`}
              >
                <BookOpen size={20} />
                {isRead ? 'Read' : 'Mark Read'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
