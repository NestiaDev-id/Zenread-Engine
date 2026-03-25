import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Info } from 'lucide-react'
import type { MediaItem } from '../types/app'

interface HeroProps {
  isDark: boolean
  featured: MediaItem | null
  sliderItems?: MediaItem[]
  onRead: (id: string) => void
}

export function Hero({ isDark, featured, sliderItems = [], onRead }: HeroProps) {
  const slides = sliderItems.length > 0 ? sliderItems : featured ? [featured] : []
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)

  useEffect(() => {
    setActiveSlideIndex(0)
  }, [slides.length])

  useEffect(() => {
    if (slides.length <= 1) {
      return
    }
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [slides.length])

  if (slides.length === 0) {
    return (
      <div className="relative h-[60vh] md:h-[78vh] min-h-[420px] w-full overflow-hidden flex items-center justify-center">
        <p className={isDark ? 'text-gray-300' : 'text-gray-700'}>Loading featured manga...</p>
      </div>
    )
  }

  const active = slides[activeSlideIndex] || slides[0]
  const backgroundImage = active.backgroundImage || active.image

  return (
    <div className="relative h-[60vh] md:h-[78vh] min-h-[420px] w-full overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0.35 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.2 }}
          transition={{ duration: 0.45 }}
          className="absolute inset-0"
        >
          <img
            src={backgroundImage}
            alt={active.title}
            className="w-full h-full object-cover object-top md:object-center"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          {active.blurColor && <div className="absolute inset-0 opacity-20" style={{ backgroundColor: active.blurColor }} />}
          {active.charaImage && (
            <div className="absolute inset-y-0 right-0 w-[58%] md:w-[52%] lg:w-[48%] pointer-events-none">
              <img
                src={active.charaImage}
                alt={`${active.title} character`}
                className="h-full w-full object-contain object-bottom"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          )}
          <div
            className={`absolute inset-0 bg-gradient-to-r ${
              isDark ? 'from-black/95 via-black/55 to-transparent' : 'from-white/95 via-white/55 to-transparent'
            }`}
          />
          <div className={`absolute inset-0 bg-gradient-to-t ${isDark ? 'from-black/90 via-transparent to-transparent' : 'from-white/90 via-transparent to-transparent'}`} />
          <div className={`absolute inset-y-0 left-1/2 right-0 ${isDark ? 'bg-gradient-to-l from-black/10 via-black/5 to-transparent' : 'bg-gradient-to-l from-white/10 via-white/5 to-transparent'}`} />
        </motion.div>
      </AnimatePresence>

      <div className="relative h-full flex flex-col justify-center px-4 md:px-12 max-w-2xl gap-4 md:gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded uppercase tracking-widest mb-4 inline-block">Featured Manga</span>
          <h2 className={`text-4xl md:text-7xl font-black mb-4 leading-tight ${isDark ? 'text-white' : 'text-black'}`}>{active.title}</h2>
          <p className={`text-sm md:text-lg line-clamp-3 mb-6 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{active.description}</p>

          <div className="flex items-center gap-4">
            <button onClick={() => onRead(active.id)} className="flex items-center gap-2 bg-white text-black px-6 md:px-8 py-2 md:py-3 rounded font-bold hover:bg-white/80 transition-all">
              <Play fill="black" size={24} />
              Read
            </button>
            <button className={`flex items-center gap-2 px-6 md:px-8 py-2 md:py-3 rounded font-bold backdrop-blur-md transition-all ${isDark ? 'bg-gray-500/30 text-white hover:bg-gray-500/50' : 'bg-gray-200/50 text-black hover:bg-gray-200/80'}`}>
              <Info size={24} />
              More Info
            </button>
          </div>

          {slides.length > 1 && (
            <div className="mt-5 flex items-center gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  onClick={() => setActiveSlideIndex(index)}
                  className={`h-1.5 rounded-full transition-all ${
                    index === activeSlideIndex ? 'w-8 bg-white' : 'w-3 bg-white/40 hover:bg-white/60'
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
