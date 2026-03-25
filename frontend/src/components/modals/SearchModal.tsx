import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, X, Play, Plus, Check } from 'lucide-react'
import type { MediaItem, UserProfile } from '../../types/app'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
  onOpenDetail: (id: string) => void
  onToggleWatchlist: (id: string) => void
  profile: UserProfile
  data: MediaItem[]
}

export function SearchModal({
  isOpen,
  onClose,
  onOpenDetail,
  onToggleWatchlist,
  profile,
  data
}: SearchModalProps) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const results =
    query.trim() === ''
      ? []
      : data.filter(
          (item) =>
            item.title.toLowerCase().includes(query.toLowerCase()) ||
            item.genre.some((g) => g.toLowerCase().includes(query.toLowerCase()))
        )

  return (
    <div className="fixed inset-0 z-[110] flex items-start justify-center p-4 md:p-20 bg-black/90 backdrop-blur-md overflow-y-auto no-scrollbar">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-6xl flex flex-col gap-8">
        <div className="flex items-center gap-4 border-b-2 border-white/20 pb-4">
          <Search size={32} className="text-red-600" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search manga..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-2xl md:text-4xl font-bold outline-none text-white placeholder:text-white/20"
          />
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
            <X size={32} />
          </button>
        </div>

        {query.trim() !== '' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {results.map((item) => {
              const isInWatchlist = profile.watchlist.includes(item.id)
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05 }}
                  onClick={() => onOpenDetail(item.id)}
                  className="relative aspect-[2/3] rounded-xl overflow-hidden cursor-pointer group shadow-xl"
                >
                  <img src={item.image} alt={item.title} className="w-full h-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                    <h4 className="text-white font-bold text-sm mb-1">{item.title}</h4>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenDetail(item.id)
                        }}
                        className="p-1.5 rounded-full bg-white text-black"
                      >
                        <Play size={12} fill="black" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onToggleWatchlist(item.id)
                        }}
                        className={`p-1.5 rounded-full ${isInWatchlist ? 'bg-red-600 text-white' : 'bg-gray-500/50 text-white'}`}
                      >
                        {isInWatchlist ? <Check size={12} /> : <Plus size={12} />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}

        {query.trim() !== '' && results.length === 0 && (
          <div className="text-center py-20 text-white/40">
            <p className="text-2xl">No results found for "{query}"</p>
          </div>
        )}
      </motion.div>
    </div>
  )
}
