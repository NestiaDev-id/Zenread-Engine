import { useEffect, useMemo, useState } from 'react'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { ProfileModal } from './components/modals/ProfileModal'
import { SearchModal } from './components/modals/SearchModal'
import { HomePage } from './pages/HomePage'
import { HistoryPage } from './pages/HistoryPage'
import { ListPage } from './pages/ListPage'
import { DetailPage } from './pages/DetailPage'
import { fetchAvailableSourceConfigs, fetchAvailableSources, fetchCatalog, fetchCatalogMulti, fetchMasterCatalog, fetchPrimaryHomeFeed } from './lib/api'
import type { PaginatedResult } from './lib/api'
import { AGGREGATE_PAGES, AGGREGATE_PAGE_SIZE, DEFAULT_SOURCE, INITIAL_PROFILE, SOURCE_KEYS } from './lib/config'
import type { ApiSourceConfig, AppView, HomeFeedData, MediaItem, UserProfile } from './types/app'

export default function App() {
  const [isDark, setIsDark] = useState(true)
  const [activeView, setActiveView] = useState<AppView>('home')
  const [previousView, setPreviousView] = useState<AppView>('home')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null)
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE)
  const [sourceKey, setSourceKey] = useState(DEFAULT_SOURCE)
  const [availableSources, setAvailableSources] = useState<string[]>([])
  const [availableSourceConfigs, setAvailableSourceConfigs] = useState<ApiSourceConfig[]>([])
  const [items, setItems] = useState<MediaItem[]>([])
  const [allListItems, setAllListItems] = useState<MediaItem[]>([])
  const [listPage, setListPage] = useState(1)
  const [listTotalPages, setListTotalPages] = useState(1)
  const [homeFeed, setHomeFeed] = useState<HomeFeedData>({
    slider: [],
    exploreList1: [],
    exploreList2: [],
    latest: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const staticSourceKeys = SOURCE_KEYS
    .split(',')
    .map((item: string) => item.trim())
    .filter(Boolean)
  const activeSources = staticSourceKeys.length > 0 ? staticSourceKeys : availableSources
  const aggregateOptions = {
    pages: Number.isNaN(AGGREGATE_PAGES) ? 5 : AGGREGATE_PAGES,
    pageSize: Number.isNaN(AGGREGATE_PAGE_SIZE) ? 24 : AGGREGATE_PAGE_SIZE
  }

  const refreshData = async () => {
    setLoading(true)
    setError(null)
    try {
      const useSources = activeSources
      const multiMode = useSources.length > 0
      let catalogResult: PaginatedResult
      if (multiMode) {
        catalogResult = await fetchCatalogMulti(useSources, {
          ...aggregateOptions,
          page: 1,
          limit: 24
        })
      } else {
        const fallback = await fetchCatalog(sourceKey === 'auto' ? 'main' : sourceKey)
        catalogResult = {
          items: fallback,
          pagination: { page: 1, limit: 24, totalItems: fallback.length, totalPages: 1 }
        }
      }
      setItems(catalogResult.items)

      let masterResult: PaginatedResult
      if (multiMode) {
        masterResult = await fetchMasterCatalog(useSources, 0.55, {
          ...aggregateOptions,
          page: 1,
          limit: 24
        })
      } else {
        masterResult = catalogResult
      }
      setAllListItems(masterResult.items)
      setListPage(masterResult.pagination.page)
      setListTotalPages(masterResult.pagination.totalPages)

      const primaryHome = await fetchPrimaryHomeFeed()
      setHomeFeed(primaryHome)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
      setItems([])
      setAllListItems([])
      setHomeFeed({
        slider: [],
        exploreList1: [],
        exploreList2: [],
        latest: []
      })
    } finally {
      setLoading(false)
    }
  }

  const loadListPage = async (page: number) => {
    try {
      const masterResult = activeSources.length > 0
        ? await fetchMasterCatalog(activeSources, 0.55, {
            ...aggregateOptions,
            page,
            limit: 24
          })
        : { items: items, pagination: { page: 1, limit: 24, totalItems: items.length, totalPages: 1 } }
      setAllListItems(masterResult.items)
      setListPage(masterResult.pagination.page)
      setListTotalPages(masterResult.pagination.totalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch page')
    }
  }

  useEffect(() => {
    const initSources = async () => {
      if (staticSourceKeys.length > 0) {
        setAvailableSources(staticSourceKeys)
        return
      }
      try {
        const fetched = await fetchAvailableSources()
        const configs = await fetchAvailableSourceConfigs()
        setAvailableSources(fetched)
        setAvailableSourceConfigs(configs)
      } catch {
        setAvailableSources([])
        setAvailableSourceConfigs([])
      }
    }
    void initSources()
  }, [])

  useEffect(() => {
    if (staticSourceKeys.length === 0 && sourceKey === 'auto' && availableSources.length === 0) {
      return
    }
    void refreshData()
  }, [sourceKey, availableSources])

  const featured = homeFeed.slider[0] || items[0] || null
  const trending = useMemo(
    () => (homeFeed.exploreList1.length > 0 ? homeFeed.exploreList1 : items.slice(0, 12)),
    [homeFeed.exploreList1, items]
  )
  const newest = useMemo(
    () => (homeFeed.exploreList2.length > 0 ? homeFeed.exploreList2 : [...items].reverse().slice(0, 12)),
    [homeFeed.exploreList2, items]
  )

  const openDetail = (id: string) => {
    setPreviousView(activeView)
    setSelectedMediaId(id)
    setActiveView('detail')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleWatchlist = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      watchlist: prev.watchlist.includes(id) ? prev.watchlist.filter((item) => item !== id) : [...prev.watchlist, id]
    }))
  }

  const combinedItems = useMemo(() => {
    const registry = new Map<string, MediaItem>()
    const allSources = [
      ...items,
      ...allListItems,
      ...homeFeed.slider,
      ...homeFeed.exploreList1,
      ...homeFeed.exploreList2,
      ...homeFeed.latest
    ]
    for (const item of allSources) {
      if (!registry.has(item.id)) registry.set(item.id, item)
    }
    return Array.from(registry.values())
  }, [items, allListItems, homeFeed])

  const addToHistory = (id: string) => {
    const found = combinedItems.find(m => m.id === id)
    if (found?.chapterUrl) {
      window.open(found.chapterUrl, '_blank')
    }

    setProfile((prev) => ({
      ...prev,
      history: [id, ...prev.history.filter((item) => item !== id)].slice(0, 20)
    }))
  }

  const selectedItem = selectedMediaId ? combinedItems.find((m) => m.id === selectedMediaId) || null : null
  const resolveSourceForItem = (item: MediaItem | null): string => {
    if (!item) {
      return sourceKey
    }
    if (sourceKey !== 'auto') {
      return sourceKey
    }
    const ref = item.chapterUrl || decodeURIComponent(item.id)
    if (!ref) {
      return sourceKey
    }
    const lowerRef = ref.toLowerCase()
    for (const config of availableSourceConfigs) {
      const root = config.sourceTargetRoot?.toLowerCase()
      const host = (() => {
        try {
          return new URL(config.sourceUrl).hostname.toLowerCase()
        } catch {
          return ''
        }
      })()
      if ((root && lowerRef.includes(root)) || (host && lowerRef.includes(host))) {
        return config.key
      }
    }
    return availableSources[0] || sourceKey
  }
  const detailSourceKey = resolveSourceForItem(selectedItem)
  const detailSeriesRef = selectedItem?.chapterUrl || selectedItem?.id || ''

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isDark ? 'bg-black text-white' : 'bg-white text-black'}`}>
      {activeView !== 'detail' && (
        <Navbar
          isDark={isDark}
          toggleTheme={() => setIsDark((v) => !v)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onNavigate={setActiveView}
          activeView={activeView}
          profile={profile}
        />
      )}

      <main>
         <div className="pt-20 px-4 md:px-12">
           <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border ${isDark ? 'border-white/10 bg-white/5' : 'border-black/10 bg-black/5'}`}>
             <span className="text-xs uppercase tracking-widest opacity-60">Sources</span>
             <input
               value={
                 SOURCE_KEYS
                   ? SOURCE_KEYS
                   : activeSources.length > 0
                     ? activeSources.join(',')
                     : sourceKey
               }
               onChange={(e) => setSourceKey(e.target.value)}
               disabled={Boolean(SOURCE_KEYS) || activeSources.length > 0}
               className={`bg-transparent text-sm font-bold outline-none ${isDark ? 'text-white' : 'text-black'}`}
             />
           </div>
         </div>

        {loading ? (
          <div className="pt-24 px-4 md:px-12 pb-20">Loading manga list...</div>
        ) : error ? (
          <div className="pt-24 px-4 md:px-12 pb-20 text-red-500">Failed loading data: {error}</div>
        ) : activeView === 'home' ? (
          <HomePage
            isDark={isDark}
            featured={featured}
            sliderItems={homeFeed.slider}
            items={combinedItems}
            trending={trending}
            newest={newest}
            profile={profile}
            onToggleWatchlist={toggleWatchlist}
            onOpenDetail={openDetail}
            onRead={addToHistory}
          />
        ) : activeView === 'history' ? (
          <HistoryPage
            isDark={isDark}
            onOpenDetail={openDetail}
            onToggleWatchlist={toggleWatchlist}
            profile={profile}
            onUpdateProfile={setProfile}
            data={combinedItems}
          />
        ) : activeView === 'detail' && selectedMediaId ? (
          <DetailPage
            item={selectedItem!}
            isDark={isDark}
            profile={profile}
            sourceKey={detailSourceKey}
            seriesRef={detailSeriesRef}
            onBack={() => setActiveView(previousView)}
            onHome={() => setActiveView('home')}
            onToggleWatchlist={toggleWatchlist}
            onRead={addToHistory}
          />
        ) : (
          <ListPage
            type="all"
            isDark={isDark}
            onOpenDetail={openDetail}
            onToggleWatchlist={toggleWatchlist}
            profile={profile}
            data={allListItems}
            serverPage={listPage}
            serverTotalPages={listTotalPages}
            onServerPageChange={loadListPage}
          />
        )}
      </main>

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} profile={profile} onUpdateProfile={setProfile} isDark={isDark} />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenDetail={openDetail}
        onToggleWatchlist={toggleWatchlist}
        profile={profile}
        data={combinedItems}
      />

      {activeView !== 'detail' && <Footer isDark={isDark} />}
    </div>
  )
}
