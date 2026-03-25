export type AppView = 'home' | 'all' | 'anime' | 'manga' | 'history' | 'detail'

export interface UserProfile {
  username: string
  avatar: string
  watchlist: string[]
  history: string[]
  preferences: {
    notifications: boolean
    autoPlay: boolean
    highQuality: boolean
  }
}

export interface MediaItem {
  id: string
  title: string
  image: string
  backgroundImage?: string
  charaImage?: string
  blurColor?: string
  rating: string
  year: string
  genre: string[]
  description: string
  type: 'anime' | 'manga'
  status: 'Ongoing' | 'Completed'
  chapterUrl?: string
}

export interface ApiContentItem {
  id: string
  title: string
  url: string
  coverImageUrl?: string
  backgroundImageUrl?: string
  charaImageUrl?: string
  blurColor?: string
  updatedAt?: string
}

export interface ApiListResponse {
  source: string
  items: ApiContentItem[]
}

export interface ApiExploreResponse {
  source: string
  exploreUrl: string
  page: number
  hasNextPage: boolean
  items: ApiContentItem[]
}

export interface ApiAggregatedContentItem {
  dedupeKey: string
  title: string
  coverImageUrl?: string
  updatedAt?: string
  entries: Array<ApiContentItem & { sourceKey?: string }>
}

export interface ApiPaginationMeta {
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

export interface ApiAggregatedListResponse {
  sources: string[]
  dedupe: 'title'
  pagination: ApiPaginationMeta
  items: ApiAggregatedContentItem[]
}

export interface ApiMasterSourceReference {
  source: string
  id: string
  url: string
  title: string
  coverImageUrl?: string
  updatedAt?: string
}

export interface ApiMasterContentItem {
  id: string
  canonicalTitle: string
  aliases: string[]
  sources: ApiMasterSourceReference[]
  coverImageUrl?: string
  updatedAt?: string
}

export interface ApiMasterListResponse {
  sources: string[]
  successfulSources: string[]
  failedSources: Array<{
    source: string
    error: string
  }>
  matching: {
    strategy: 'fuzzy-title'
    threshold: number
  }
  pagination: ApiPaginationMeta
  items: ApiMasterContentItem[]
}

export interface ApiPrimaryHomeResponse {
  source: string
  failed: Array<{
    source: string
    error: string
  }>
  slider: ApiContentItem[]
  sections: {
    exploreList1: ApiContentItem[]
    exploreList2: ApiContentItem[]
    latest: ApiContentItem[]
  }
}

export interface ApiSourceConfig {
  key: string
  sourceUrl: string
  sourceTargetRoot: string | null
}

export interface ApiRootResponse {
  name: string
  status: string
  defaultSource: string
  sources: string[]
  sourceConfigs?: ApiSourceConfig[]
}

export interface HomeFeedData {
  slider: MediaItem[]
  exploreList1: MediaItem[]
  exploreList2: MediaItem[]
  latest: MediaItem[]
}
export interface ContentChapter {
  id: string
  title: string
  url: string
  thumbnailUrl?: string
  createdAt?: string
  updatedAt?: string
}

export interface SeriesChaptersResponse {
  seriesId: string
  seriesUrl: string
  chapters: ContentChapter[]
}

export interface SeriesDetailResponse {
  id: string
  title: string
  url: string
  coverImageUrl?: string
  backgroundImageUrl?: string
  charaImageUrl?: string
  blurColor?: string
  description?: string
  rating?: string
  year?: string
  status?: string
  author?: string
  artist?: string
  type?: string
  format?: string
  genres: string[]
  alternativeTitles: string[]
  viewCount?: string
  bookmarkCount?: string
}
