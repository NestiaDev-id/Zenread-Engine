import type {
  ChapterImagesResponse,
  ContentListResponse,
  ExploreQuery,
  ExploreResponse,
  SeriesChaptersResponse,
  SeriesDetailResponse
} from '../models/content.js'

export interface ContentAdapter {
  fetchLatestContent(): Promise<ContentListResponse>
  fetchChapterImages(chapterId: string): Promise<ChapterImagesResponse>
  fetchExplore(query: ExploreQuery): Promise<ExploreResponse>
  detectMaxExplorePages(pageSize: number): Promise<number | null>
  fetchSeriesChapters(seriesId: string): Promise<SeriesChaptersResponse>
  fetchSeriesDetail(seriesId: string): Promise<SeriesDetailResponse>
}
