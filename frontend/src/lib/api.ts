import { API_BASE_URL } from './config'
import type {
  ApiAggregatedContentItem,
  ApiAggregatedListResponse,
  ApiContentItem,
  ApiExploreResponse,
  ApiListResponse,
  ApiMasterListResponse,
  ApiPaginationMeta,
  ApiRootResponse,
  ApiSourceConfig,
  ApiPrimaryHomeResponse,
  HomeFeedData,
  MediaItem,
  SeriesChaptersResponse,
  SeriesDetailResponse
} from '../types/app'

export async function fetchRootConfig(): Promise<ApiRootResponse> {
  return fetchJson<ApiRootResponse>(`${API_BASE_URL}/`)
}

export async function fetchAvailableSources(): Promise<string[]> {
  const payload = await fetchRootConfig()
  return payload.sources || []
}

export async function fetchAvailableSourceConfigs(): Promise<ApiSourceConfig[]> {
  const payload = await fetchRootConfig()
  return payload.sourceConfigs || []
}

const mapApiItem = (item: ApiContentItem): MediaItem => {
  const updatedYearMatch = item.updatedAt?.match(/\b(19|20)\d{2}\b/)
  return {
    id: item.id,
    title: item.title,
    image: item.coverImageUrl || 'https://picsum.photos/seed/fallback/600/900',
    backgroundImage: item.backgroundImageUrl || item.coverImageUrl,
    charaImage: item.charaImageUrl,
    blurColor: item.blurColor,
    rating: '8.0',
    year: updatedYearMatch?.[0] || '2024',
    genre: ['Manga'],
    description: item.updatedAt ? `Updated: ${item.updatedAt}` : 'Available to read',
    type: 'manga',
    status: 'Ongoing',
    chapterUrl: item.url
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

export async function fetchCatalog(sourceKey: string): Promise<MediaItem[]> {
  const [listRes, exploreRes] = await Promise.all([
    fetchJson<ApiListResponse>(`${API_BASE_URL}/api/list?source=${encodeURIComponent(sourceKey)}`),
    fetchJson<ApiExploreResponse>(`${API_BASE_URL}/api/explore?source=${encodeURIComponent(sourceKey)}&page=1`)
  ])

  const merged = [...listRes.items, ...exploreRes.items]
  const unique = new Map<string, ApiContentItem>()
  for (const item of merged) {
    if (!unique.has(item.id)) unique.set(item.id, item)
  }

  return Array.from(unique.values()).map(mapApiItem)
}

const flattenAggregatedItem = (item: ApiAggregatedContentItem): ApiContentItem => {
  const primaryEntry = item.entries[0]
  return {
    id: primaryEntry?.id || item.dedupeKey,
    title: item.title,
    url: primaryEntry?.url || '',
    coverImageUrl: item.coverImageUrl || primaryEntry?.coverImageUrl,
    updatedAt: item.updatedAt || primaryEntry?.updatedAt
  }
}

export interface PaginatedResult {
  items: MediaItem[]
  pagination: ApiPaginationMeta
}

export async function fetchCatalogMulti(
  sourceKeys: string[],
  options?: {
    pages?: number
    pageSize?: number
    page?: number
    limit?: number
  }
): Promise<PaginatedResult> {
  const selected = sourceKeys.map((item) => item.trim()).filter(Boolean)
  if (selected.length === 0) {
    return { items: [], pagination: { page: 1, limit: 24, totalItems: 0, totalPages: 0 } }
  }

  const params = new URLSearchParams()
  params.set('sources', selected.join(','))
  if (options?.pages) {
    params.set('pages', String(options.pages))
  }
  if (options?.pageSize) {
    params.set('pageSize', String(options.pageSize))
  }
  params.set('page', String(options?.page ?? 1))
  params.set('limit', String(options?.limit ?? 24))

  const response = await fetchJson<ApiAggregatedListResponse>(
    `${API_BASE_URL}/api/list/all?${params.toString()}`
  )

  return {
    items: response.items.map((item) => mapApiItem(flattenAggregatedItem(item))),
    pagination: response.pagination
  }
}

export async function fetchMasterCatalog(
  sourceKeys: string[],
  threshold = 0.6,
  options?: {
    pages?: number
    pageSize?: number
    page?: number
    limit?: number
  }
): Promise<PaginatedResult> {
  const selected = sourceKeys.map((item) => item.trim()).filter(Boolean)
  if (selected.length === 0) {
    return { items: [], pagination: { page: 1, limit: 24, totalItems: 0, totalPages: 0 } }
  }

  const params = new URLSearchParams()
  params.set('sources', selected.join(','))
  params.set('threshold', threshold.toString())
  if (options?.pages) {
    params.set('pages', String(options.pages))
  }
  if (options?.pageSize) {
    params.set('pageSize', String(options.pageSize))
  }
  params.set('page', String(options?.page ?? 1))
  params.set('limit', String(options?.limit ?? 24))

  const response = await fetchJson<ApiMasterListResponse>(
    `${API_BASE_URL}/api/master/list?${params.toString()}`
  )

  return {
    items: response.items.map((item) =>
      mapApiItem({
        id: item.id,
        title: item.canonicalTitle,
        url: item.sources[0]?.url || '',
        coverImageUrl: item.coverImageUrl || item.sources[0]?.coverImageUrl,
        updatedAt: item.updatedAt || item.sources[0]?.updatedAt
      })
    ),
    pagination: response.pagination
  }
}

export async function fetchPrimaryHomeFeed(): Promise<HomeFeedData> {
  const response = await fetchJson<ApiPrimaryHomeResponse>(`${API_BASE_URL}/api/primary/home`)
  return {
    slider: response.slider.map(mapApiItem),
    exploreList1: response.sections.exploreList1.map(mapApiItem),
    exploreList2: response.sections.exploreList2.map(mapApiItem),
    latest: response.sections.latest.map(mapApiItem)
  }
}
export async function fetchSeriesChapters(seriesId: string, sourceKey: string): Promise<SeriesChaptersResponse> {
  return fetchJson<SeriesChaptersResponse>(
    `${API_BASE_URL}/api/series/${encodeURIComponent(seriesId)}/chapters?source=${encodeURIComponent(sourceKey)}`
  )
}

export async function fetchSeriesDetail(seriesId: string, sourceKey: string): Promise<SeriesDetailResponse> {
  return fetchJson<SeriesDetailResponse>(
    `${API_BASE_URL}/api/series/${encodeURIComponent(sourceKey)}/${encodeURIComponent(seriesId)}/detail`
  )
}
