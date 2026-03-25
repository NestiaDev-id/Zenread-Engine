export interface ContentSummary {
  id: string
  title: string
  url: string
  coverImageUrl?: string
  backgroundImageUrl?: string
  charaImageUrl?: string
  blurColor?: string
  updatedAt?: string
  sourceKey?: string
}

export interface ContentChapter {
  id: string
  title: string
  url: string
  thumbnailUrl?: string
  createdAt?: string
}

export interface ContentListResponse {
  source: string
  items: ContentSummary[]
  meta?: ExplorePageMeta
}

export interface ChapterImagesResponse {
  chapterId: string
  chapterUrl: string
  images: string[]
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

export interface ExploreQuery {
  [key: string]: string
}

export interface ExploreResponse {
  source: string
  exploreUrl: string
  query: ExploreQuery
  page: number
  hasNextPage: boolean
  items: ContentSummary[]
  meta?: ExplorePageMeta
}

export interface ExplorePageMeta {
  page: number
  pageSize?: number
  totalPage?: number
  totalRecord?: number
}

export interface AggregatedContentItem {
  dedupeKey: string
  title: string
  entries: ContentSummary[]
  coverImageUrl?: string
  updatedAt?: string
}

export interface AggregatedContentListResponse {
  sources: string[]
  successfulSources?: string[]
  failedSources?: Array<{
    source: string
    error: string
  }>
  dedupe: 'title'
  items: AggregatedContentItem[]
}

export interface MasterSourceReference {
  source: string
  id: string
  url: string
  title: string
  coverImageUrl?: string
  updatedAt?: string
}

export interface MasterContentItem {
  id: string
  canonicalTitle: string
  aliases: string[]
  sources: MasterSourceReference[]
  coverImageUrl?: string
  updatedAt?: string
}

export interface MasterContentListResponse {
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
  items: MasterContentItem[]
}

export interface MasterChapterSourceReference {
  source: string
  id: string
  url: string
  title: string
}

export interface MasterChapterItem {
  id: string
  title: string
  primarySource?: MasterChapterSourceReference
  sources: MasterChapterSourceReference[]
}

export interface MasterChapterListResponse {
  masterId: string
  canonicalTitle: string
  priority: string[]
  chapters: MasterChapterItem[]
}

export interface MasterChapterImagesResponse {
  masterId: string
  chapterId: string
  chosenSource: string
  attemptedSources: Array<{
    source: string
    success: boolean
    error?: string
  }>
  images: string[]
}

export interface PaginationMeta {
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

export interface PaginatedAggregatedContentListResponse {
  sources: string[]
  successfulSources?: string[]
  failedSources?: Array<{
    source: string
    error: string
  }>
  dedupe: 'title'
  pagination: PaginationMeta
  items: AggregatedContentItem[]
}

export interface PaginatedMasterContentListResponse {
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
  pagination: PaginationMeta
  items: MasterContentItem[]
}
