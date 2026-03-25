import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Bell, Moon, Sun, Menu, X } from 'lucide-react'
import { APP_NAME } from '../lib/config'
import type { AppView, UserProfile } from '../types/app'

interface NavbarProps {
  isDark: boolean
  toggleTheme: () => void
  onOpenProfile: () => void
  onOpenSearch: () => void
  onNavigate: (view: AppView) => void
  activeView: AppView
  profile: UserProfile
}

export function Navbar({
  isDark,
  toggleTheme,
  onOpenProfile,
  onOpenSearch,
  onNavigate,
  activeView,
  profile
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const navLinks: { label: string; value: AppView }[] = [
    { label: 'Home', value: 'home' },
    { label: 'All List', value: 'all' },
    { label: 'Anime', value: 'anime' },
    { label: 'Manga', value: 'manga' },
    { label: 'History', value: 'history' }
  ]

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-500 px-4 md:px-12 py-4 flex items-center justify-between ${isScrolled ? (isDark ? 'bg-black/90 backdrop-blur-md' : 'bg-white/90 backdrop-blur-md shadow-sm') : 'bg-gradient-to-b from-black/50 to-transparent'}`}>
      <div className="flex items-center gap-8">
        <h1 className="text-2xl md:text-3xl font-black tracking-tighter text-red-600">{APP_NAME}</h1>
        <ul className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => (
            <li key={link.value}>
              <button
                onClick={() => onNavigate(link.value)}
                className={`text-sm font-medium transition-colors hover:opacity-70 ${activeView === link.value ? 'text-red-600' : isDark ? 'text-gray-200' : 'text-gray-800'}`}
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        <button onClick={onOpenSearch} className={`p-2 rounded-full transition-colors ${isDark ? 'text-white hover:bg-white/10' : 'text-black hover:bg-black/5'}`}>
          <Search size={20} />
        </button>
        <button onClick={toggleTheme} className={`p-2 rounded-full transition-colors ${isDark ? 'text-white hover:bg-white/10' : 'text-black hover:bg-black/5'}`}>
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button className={`hidden md:block p-2 rounded-full transition-colors ${isDark ? 'text-white hover:bg-white/10' : 'text-black hover:bg-black/5'}`}>
          <Bell size={20} />
        </button>
        <div onClick={onOpenProfile} className="w-8 h-8 rounded bg-red-600 flex items-center justify-center text-white cursor-pointer overflow-hidden border-2 border-transparent hover:border-white transition-all">
          <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" loading="lazy" />
        </div>
        <button className="lg:hidden p-2" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`absolute top-full left-0 w-full p-6 lg:hidden flex flex-col gap-4 ${isDark ? 'bg-black text-white' : 'bg-white text-black shadow-xl'}`}
          >
            {navLinks.map((link) => (
              <button
                key={link.value}
                onClick={() => {
                  onNavigate(link.value)
                  setIsMobileMenuOpen(false)
                }}
                className={`text-lg font-semibold border-b border-gray-500/20 pb-2 text-left ${activeView === link.value ? 'text-red-600' : ''}`}
              >
                {link.label}
              </button>
            ))}
            <button onClick={onOpenSearch} className="text-lg font-semibold text-left">Search</button>
            <button onClick={onOpenProfile} className="text-lg font-semibold text-left">Profile Settings</button>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
