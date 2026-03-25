import { Hero } from '../components/Hero'
import { MediaRow } from '../components/MediaRow'
import type { MediaItem, UserProfile } from '../types/app'

interface HomePageProps {
  isDark: boolean
  featured: MediaItem | null
  sliderItems?: MediaItem[]
  items: MediaItem[]
  trending: MediaItem[]
  newest: MediaItem[]
  profile: UserProfile
  onToggleWatchlist: (id: string) => void
  onOpenDetail: (id: string) => void
  onRead: (id: string) => void
}

export function HomePage({
  isDark,
  featured,
  sliderItems = [],
  items,
  trending,
  newest,
  profile,
  onToggleWatchlist,
  onOpenDetail,
  onRead
}: HomePageProps) {
  return (
    <>
      <Hero isDark={isDark} featured={featured} sliderItems={sliderItems} onRead={onRead} />

      <div className="relative -mt-16 md:-mt-32 z-20 pb-20">
        {profile.history.length > 0 && (
          <MediaRow
            title="Recently Viewed"
            data={profile.history.map((id) => items.find((item) => item.id === id)).filter(Boolean) as MediaItem[]}
            isDark={isDark}
            profile={profile}
            onToggleWatchlist={onToggleWatchlist}
            onOpenDetail={onOpenDetail}
            onRead={onRead}
          />
        )}

        <MediaRow
          title="Trending Now"
          data={trending}
          isDark={isDark}
          profile={profile}
          onToggleWatchlist={onToggleWatchlist}
          onOpenDetail={onOpenDetail}
          onRead={onRead}
        />

        <MediaRow
          title="New Releases"
          data={newest}
          isDark={isDark}
          profile={profile}
          onToggleWatchlist={onToggleWatchlist}
          onOpenDetail={onOpenDetail}
          onRead={onRead}
        />
      </div>
    </>
  )
}
