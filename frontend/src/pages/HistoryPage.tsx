import { motion, AnimatePresence } from 'framer-motion'
import { History, X, Star, Plus, Check } from 'lucide-react'
import type { MediaItem, UserProfile } from '../types/app'

interface HistoryPageProps {
  isDark: boolean
  onOpenDetail: (id: string) => void
  onToggleWatchlist: (id: string) => void
  profile: UserProfile
  onUpdateProfile: (p: UserProfile) => void
  data: MediaItem[]
}

export function HistoryPage({
  isDark,
  onOpenDetail,
  onToggleWatchlist,
  profile,
  onUpdateProfile,
  data
}: HistoryPageProps) {
  const historyItems = profile.history.map((id) => data.find((item) => item.id === id)).filter(Boolean) as MediaItem[]

  const clearHistory = () => {
    onUpdateProfile({ ...profile, history: [] })
  }

  return (
    <div className={`pt-24 min-h-screen px-4 md:px-12 pb-20 ${isDark ? 'bg-black text-white' : 'bg-gray-50 text-black'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2">Reading History</h1>
            <p className="opacity-60 text-sm md:text-base">You have opened {historyItems.length} items recently</p>
          </div>
          {historyItems.length > 0 && (
            <button onClick={clearHistory} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-600/20">
              <X size={20} />
              Clear History
            </button>
          )}
        </div>

        {historyItems.length === 0 ? (
          <div className="text-center py-32 opacity-30">
            <History size={80} className="mx-auto mb-6" />
            <h3 className="text-2xl font-bold">No history found</h3>
            <p className="mt-2">Open some titles first to see them here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {historyItems.map((item) => {
                const isInWatchlist = profile.watchlist.includes(item.id)
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className={`flex gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.02] ${isDark ? 'bg-zinc-900 border-white/10' : 'bg-white border-black/10 shadow-lg'}`}
                  >
                    <div className="w-24 h-36 flex-none rounded-xl overflow-hidden cursor-pointer" onClick={() => onOpenDetail(item.id)}>
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" loading="lazy" />
                    </div>
                    <div className="flex flex-col justify-between py-1 flex-1">
                      <div>
                        <h4 className="font-bold text-lg line-clamp-1 mb-1">{item.title}</h4>
                        <div className="flex items-center gap-2 text-xs opacity-60 mb-2">
                          <span className="text-yellow-500 font-bold flex items-center gap-0.5">
                            <Star size={12} fill="currentColor" /> {item.rating}
                          </span>
                          <span>•</span>
                          <span>{item.type.toUpperCase()}</span>
                          <span>•</span>
                          <span>{item.year}</span>
                        </div>
                        <p className="text-xs opacity-50 line-clamp-2 leading-relaxed">{item.description}</p>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => onOpenDetail(item.id)} className="flex-1 bg-red-600 text-white text-xs font-bold py-2 rounded-lg hover:bg-red-700 transition-colors">
                          Open
                        </button>
                        <button onClick={() => onToggleWatchlist(item.id)} className={`p-2 rounded-lg border transition-colors ${isInWatchlist ? 'bg-red-600 border-red-600 text-white' : 'border-gray-500/20'}`}>
                          {isInWatchlist ? <Check size={16} /> : <Plus size={16} />}
                        </button>
                        <button onClick={() => onUpdateProfile({ ...profile, history: profile.history.filter((id) => id !== item.id) })} className="p-2 rounded-lg border border-gray-500/20 hover:bg-red-600/10 hover:border-red-600/20 transition-colors">
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  )
}
