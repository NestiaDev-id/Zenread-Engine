import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { User, Plus, Camera } from 'lucide-react'
import type { UserProfile } from '../../types/app'

interface ProfileModalProps {
  isOpen: boolean
  onClose: () => void
  profile: UserProfile
  onUpdateProfile: (p: UserProfile) => void
  isDark: boolean
}

export function ProfileModal({
  isOpen,
  onClose,
  profile,
  onUpdateProfile,
  isDark
}: ProfileModalProps) {
  const [tempUsername, setTempUsername] = useState(profile.username)
  const [activeTab, setActiveTab] = useState<'profile' | 'watchlist'>('profile')

  useEffect(() => {
    if (isOpen) {
      setActiveTab('profile')
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl flex flex-col md:flex-row ${isDark ? 'bg-zinc-900 text-white border border-white/10' : 'bg-white text-black shadow-2xl'}`}>
        <div className={`w-full md:w-64 p-6 flex flex-col gap-2 ${isDark ? 'bg-black/40' : 'bg-gray-100'}`}>
          <div className="flex flex-col items-center gap-4 mb-8">
            <div className="relative group">
              <img src={profile.avatar} alt="Avatar" className="w-24 h-24 rounded-full object-cover border-4 border-red-600" loading="lazy" />
              <button className="absolute bottom-0 right-0 p-2 bg-red-600 rounded-full text-white hover:bg-red-700 transition-colors shadow-lg">
                <Camera size={16} />
              </button>
            </div>
            <h4 className="font-bold text-lg">{profile.username}</h4>
          </div>

          {[
            { id: 'profile', label: 'Profile Settings', icon: User },
            { id: 'watchlist', label: 'My Watchlist', icon: Plus }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'profile' | 'watchlist')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === tab.id ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : `hover:bg-red-600/10 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}`}
            >
              <tab.icon size={20} />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}

          <div className="mt-auto pt-6 border-t border-gray-500/20">
            <button onClick={onClose} className={`w-full py-3 rounded-xl font-bold transition-colors ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'}`}>
              Close
            </button>
          </div>
        </div>

        <div className="flex-1 p-8 overflow-y-auto no-scrollbar">
          {activeTab === 'profile' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-2xl font-bold mb-6">Account Settings</h3>
                <div className="space-y-4">
                  <label className="block text-sm font-medium opacity-70">Username</label>
                  <div className="flex gap-4">
                    <input
                      type="text"
                      value={tempUsername}
                      onChange={(e) => setTempUsername(e.target.value)}
                      className={`flex-1 px-4 py-3 rounded-xl border-2 transition-all outline-none ${isDark ? 'bg-white/5 border-white/10 focus:border-red-600' : 'bg-gray-50 border-gray-200 focus:border-red-600'}`}
                    />
                    <button onClick={() => onUpdateProfile({ ...profile, username: tempUsername })} className="bg-red-600 text-white px-6 rounded-xl font-bold hover:bg-red-700 transition-colors">
                      Save
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold mb-4 opacity-70 uppercase tracking-widest text-xs">Preferences</h4>
                <div className="space-y-4">
                  {[
                    { id: 'notifications', label: 'Notifications', desc: 'Get updates about new releases' },
                    { id: 'autoPlay', label: 'Auto-open chapter', desc: 'Open chapter details after click' },
                    { id: 'highQuality', label: 'High Quality Images', desc: 'Prefer HQ proxies when available' }
                  ].map((pref) => (
                    <div key={pref.id} className="flex items-center justify-between p-4 rounded-xl bg-black/20 border border-white/5">
                      <div>
                        <p className="font-bold">{pref.label}</p>
                        <p className="text-sm opacity-60">{pref.desc}</p>
                      </div>
                      <button
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            preferences: {
                              ...profile.preferences,
                              [pref.id]: !profile.preferences[pref.id as keyof UserProfile['preferences']]
                            }
                          })
                        }
                        className={`w-12 h-6 rounded-full transition-all relative ${profile.preferences[pref.id as keyof UserProfile['preferences']] ? 'bg-red-600' : 'bg-gray-600'}`}
                      >
                        <motion.div
                          animate={{ x: profile.preferences[pref.id as keyof UserProfile['preferences']] ? 24 : 4 }}
                          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'watchlist' && (
            <div>
              <h3 className="text-2xl font-bold mb-6">My Watchlist</h3>
              <div className="text-sm opacity-60">Watchlist saved locally for this session.</div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
