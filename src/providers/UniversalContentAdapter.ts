import type {
  ChapterImagesResponse,
  ContentListResponse,
  ContentSummary,
  ExploreQuery,
  ExploreResponse,
  SeriesChaptersResponse,
  SeriesDetailResponse
} from '../models/content.js'
import { HttpError } from '../models/error.js'
import { DOMParser } from '../parsers/DOMParser.js'
import type { ContentAdapter } from './ContentAdapter.js'
import { idToUrl } from '../utils/url.js'
import {
  buildVariantCandidates,
  ensureValidResolvedSource,
  isAllowedTargetHost,
  type SourceResolverOptions
} from '../utils/sourceResolver.js'

export class UniversalContentAdapter implements ContentAdapter {
  private readonly parser: DOMParser
  private readonly sourceHubUrl: string
  private readonly sourceApiBaseUrl: string | null
  private readonly resolverOptions: SourceResolverOptions
  private readonly formatId: string | null
  private resolvedSourceUrl: string | null

  public constructor(
    sourceUrl: string,
    parser: DOMParser,
    resolverOptions: SourceResolverOptions,
    sourceApiBaseUrl: string | null,
    formatId?: string | null
  ) {
    this.sourceHubUrl = sourceUrl
    this.sourceApiBaseUrl = sourceApiBaseUrl
    this.resolverOptions = resolverOptions
    this.resolvedSourceUrl = null
    this.parser = parser
    this.formatId = formatId || null
  }

  public async fetchLatestContent(): Promise<ContentListResponse> {
    const sourceUrl = await this.resolveSourceUrl();
    const html = await this.fetchHtml(sourceUrl);
    const parsedItems = this.parser.parseContentList(html, sourceUrl);
    if (parsedItems.length === 0) {
      const apiResult = await this.fetchListFromSourceApi({ page: '1', page_size: '24' });
      return {
        source: sourceUrl,
        items: apiResult.items,
        meta: apiResult.meta,
      };
    }

    return {
      source: sourceUrl,
      items: parsedItems,
    };
  }

  public async fetchChapterImages(chapterId: string): Promise<ChapterImagesResponse> {
    const sourceUrl = await this.resolveSourceUrl()
    const chapterUrl = idToUrl(chapterId, sourceUrl)
    const html = await this.fetchHtml(chapterUrl)
    let images = this.parser.parseChapterImages(html, chapterUrl)
    if (images.length === 0) {
      images = await this.fetchChapterImagesFromSourceApi(chapterUrl)
    }

    return {
      chapterId,
      chapterUrl,
      images
    }
  }

  public async fetchExplore(query: ExploreQuery): Promise<ExploreResponse> {
    const sourceUrl = await this.resolveSourceUrl();
    const exploreUrl = new URL('/explore', sourceUrl);
    const pageRaw = query.page || '1';
    const pageSizeRaw = query.page_size || '24';
    const normalizedPage = Number.parseInt(pageRaw, 10);
    const normalizedPageSize = Number.parseInt(pageSizeRaw, 10);
    const page = Number.isNaN(normalizedPage) || normalizedPage <= 0 ? '1' : String(normalizedPage);
    const pageSize = Number.isNaN(normalizedPageSize) || normalizedPageSize <= 0 ? '24' : String(normalizedPageSize);

    for (const [key, value] of Object.entries(query)) {
      if (!value) {
        continue;
      }
      exploreUrl.searchParams.set(key, value);
    }

    if (this.sourceApiBaseUrl) {
      const apiResult = await this.fetchListFromSourceApi({
        page,
        page_size: pageSize,
        q: query.search || '',
        genre: query.genre || '',
        year: query.year || '',
        sort_by: 'updated_at',
        sort_order: 'desc',
      });

      if (apiResult.items.length > 0) {
        return {
          source: sourceUrl,
          exploreUrl: exploreUrl.toString(),
          query,
          page: Number.parseInt(page, 10),
          hasNextPage: apiResult.items.length >= Number.parseInt(pageSize, 10),
          items: apiResult.items,
          meta: apiResult.meta,
        };
      }
    }

    const html = await this.fetchHtml(exploreUrl.toString());
    const parsedItems = this.parser.parseContentList(html, sourceUrl);
    const metadata = this.parser.parseExploreMetadata(html, query);
    if (parsedItems.length === 0) {
      const apiResult = await this.fetchListFromSourceApi({
        page,
        page_size: pageSize,
        q: query.search || '',
        genre: query.genre || '',
        year: query.year || '',
        sort_by: 'updated_at',
        sort_order: 'desc',
      });
      return {
        source: sourceUrl,
        exploreUrl: exploreUrl.toString(),
        query,
        page: Number.parseInt(page, 10),
        hasNextPage: apiResult.items.length >= Number.parseInt(pageSize, 10),
        items: apiResult.items,
        meta: apiResult.meta,
      };
    }

    return {
      source: sourceUrl,
      exploreUrl: exploreUrl.toString(),
      query,
      page: metadata.page,
      hasNextPage: metadata.hasNextPage,
      items: parsedItems,
    };
  }

  public async detectMaxExplorePages(pageSize: number): Promise<number | null> {
    if (!this.sourceApiBaseUrl) {
      return null
    }

    const sourceUrl = await this.resolveSourceUrl()
    if (this.isFormatB_Api()) {
      return this.detectFormatBMaxPages(pageSize, sourceUrl)
    }

    return this.detectFormatAMaxPages(pageSize, sourceUrl)
  }

  public async fetchSeriesChapters(seriesId: string): Promise<SeriesChaptersResponse> {
    const sourceUrl = await this.resolveSourceUrl()
    const seriesUrl = idToUrl(seriesId, sourceUrl)
    const html = await this.fetchHtml(seriesUrl)
    let chapters = this.parser.parseChapterList(html, sourceUrl)
    if (chapters.length === 0) {
      chapters = await this.fetchChapterListFromSourceApi(seriesUrl)
    }

    return {
      seriesId,
      seriesUrl,
      chapters
    }
  }

  public async fetchSeriesDetail(seriesId: string): Promise<SeriesDetailResponse> {
    const sourceUrl = await this.resolveSourceUrl()
    const seriesUrl = idToUrl(seriesId, sourceUrl)

    if (this.sourceApiBaseUrl) {
      if (this.isFormatB_Api()) {
        return this.fetchSeriesDetailFormatB(seriesUrl, sourceUrl)
      } else {
        return this.fetchSeriesDetailFormatA(seriesUrl, sourceUrl)
      }
    }

    throw new HttpError(501, 'NOT_IMPLEMENTED', 'HTML scraping for detail page is not implemented')
  }

  private async fetchSeriesDetailFormatA(seriesUrl: string, sourceUrl: string): Promise<SeriesDetailResponse> {
    const seriesId = new URL(seriesUrl).pathname.split('/').filter(Boolean).at(-1)
    if (!seriesId) throw new HttpError(400, 'BAD_REQUEST', 'Invalid series URL')

    const endpoint = new URL(`/v1/manga/detail/${seriesId}`, this.sourceApiBaseUrl!)
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) throw new HttpError(response.status, 'FETCH_FAILED', 'Failed to fetch detail from FormatA API')
    const payload = await response.json() as any
    const data = payload.data || {}

    return {
      id: encodeURIComponent(seriesUrl),
      title: data.title || '',
      url: seriesUrl,
      coverImageUrl: data.cover_image_url || data.cover_portrait_url,
      backgroundImageUrl: data.cover_image_url || data.background_image,
      charaImageUrl: data.chara_image,
      blurColor: data.blur_color,
      description: data.description || data.synopsis,
      rating: data.user_rate?.toString() || data.rating?.toString(),
      year: data.release_year?.toString() || (data.released_at ? String(new Date(data.released_at).getFullYear()) : undefined),
      status: data.status,
      author: data.taxonomy?.Author?.map((a: any) => a.name).join(', ') || data.authors?.map((a: any) => a.name).join(', '),
      artist: data.taxonomy?.Artist?.map((a: any) => a.name).join(', ') || data.artists?.map((a: any) => a.name).join(', '),
      type: data.taxonomy?.Type?.map((t: any) => t.name).join(', ') || data.type,
      format: data.taxonomy?.Format?.map((f: any) => f.name).join(', ') || data.format,
      genres: data.taxonomy?.Genre?.map((g: any) => g.name) || data.genres?.map((g: any) => g.name || g) || [],
      alternativeTitles: data.alternative_title ? [data.alternative_title] : (data.alternative_titles || []),
      viewCount: data.view_count?.toString() || data.views_count?.toString(),
      bookmarkCount: data.bookmark_count?.toString() || data.bookmarks_count?.toString()
    }
  }

  private async fetchSeriesDetailFormatB(seriesUrl: string, sourceUrl: string): Promise<SeriesDetailResponse> {
    const series = new URL(seriesUrl)
    const slugCandidate = series.searchParams.get('slug') || series.pathname.split('/').filter(Boolean).at(-1)
    if (!slugCandidate) throw new HttpError(400, 'BAD_REQUEST', 'Invalid series URL')

    const endpoint = new URL(`/series/${slugCandidate}`, this.sourceApiBaseUrl!)
    endpoint.searchParams.set('includeMeta', 'true')

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) throw new HttpError(response.status, 'FETCH_FAILED', 'Failed to fetch detail from FormatB API')
    const payload = await response.json() as any
    const data = payload.data?.data || {}

    return {
      id: encodeURIComponent(seriesUrl),
      title: data.title || '',
      url: seriesUrl,
      coverImageUrl: data.coverImage,
      backgroundImageUrl: data.backgroundImage || data.coverImage,
      description: data.synopsis,
      rating: data.rating?.toString(),
      year: data.releaseDate?.toString(),
      status: data.status,
      author: data.author,
      artist: data.artist || data.author,
      type: data.type,
      genres: data.genres?.map((g: any) => g.data?.name || g.name || g) || [],
      alternativeTitles: data.nativeTitle ? [data.nativeTitle] : [],
      viewCount: payload.data?.metadata?.views?.total?.toString(),
      bookmarkCount: payload.data?.metadata?.bookmarkCount?.toString()
    }
  }

  private async resolveSourceUrl(): Promise<string> {
    if (this.resolvedSourceUrl) {
      return this.resolvedSourceUrl
    }

    const hubHtml = await this.fetchHtml(this.sourceHubUrl)
    const hubHost = new URL(this.sourceHubUrl).hostname

    if (
      this.parser.isLikelyContentPage(hubHtml) &&
      isAllowedTargetHost(hubHost, this.resolverOptions)
    ) {
      this.resolvedSourceUrl = this.sourceHubUrl
      ensureValidResolvedSource(this.resolvedSourceUrl, this.resolverOptions)
      return this.resolvedSourceUrl
    }

    const hubCandidates = this.parser
      .extractExternalLinks(hubHtml, this.sourceHubUrl)
      .filter((candidate) => {
        const host = new URL(candidate).hostname
        return isAllowedTargetHost(host, this.resolverOptions)
      })
    const fallbackCandidates = buildVariantCandidates(this.resolverOptions)
    const candidates = [...new Set([...hubCandidates, ...fallbackCandidates])]

    for (const candidate of candidates) {
      try {
        const candidateHtml = await this.fetchHtml(candidate)
        if (this.parser.isLikelyContentPage(candidateHtml)) {
          this.resolvedSourceUrl = candidate
          ensureValidResolvedSource(this.resolvedSourceUrl, this.resolverOptions)
          return this.resolvedSourceUrl
        }
      } catch {
        continue
      }
    }

    throw new HttpError(
      502,
      'SOURCE_RESOLUTION_FAILED',
      `Could not resolve active content source from hub URL: ${this.sourceHubUrl}`
    )
  }

  private async fetchHtml(url: string): Promise<string> {
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    })

    if (!response.ok) {
      throw new HttpError(
        response.status,
        'UPSTREAM_HTML_FETCH_FAILED',
        `Failed to fetch source HTML: ${url}`
      )
    }

    return response.text()
  }

  private async fetchListFromSourceApi(query: Record<string, string>): Promise<{ items: ContentSummary[]; meta?: any }> {
    if (!this.sourceApiBaseUrl) {
      return { items: [] };
    }

    const sourceUrl = await this.resolveSourceUrl();
    if (this.isFormatB_Api()) {
      return this.fetchListFormatB(query, sourceUrl);
    }
    const endpoint = new URL('/v1/manga/list', this.sourceApiBaseUrl);

    for (const [key, value] of Object.entries(query)) {
      if (!value) {
        continue;
      }
      endpoint.searchParams.set(key, value);
    }

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      return { items: [] };
    }

    const payload = (await response.json()) as {
      data?: Array<{
        id?: string;
        manga_id?: string;
        title?: string;
        cover_image_url?: string;
        updated_at?: string;
        data?: {
          title?: string;
        };
      }>;
      meta?: {
        page?: number;
        page_size?: number;
        total_page?: number;
        total_record?: number;
      };
    };

    const items = (payload.data || [])
      .filter((item) => (item.manga_id || item.id) && (item.title || item.data?.title))
      .map((item) => {
        const id = item.manga_id || item.id;
        const seriesUrl = new URL(`/series/${id}`, sourceUrl).toString();
        return {
          id: encodeURIComponent(seriesUrl),
          title: (item.title || item.data?.title) as string,
          url: seriesUrl,
          coverImageUrl: item.cover_image_url,
          updatedAt: item.updated_at,
        };
      });

    const meta = payload.meta
      ? {
          page: payload.meta.page,
          pageSize: payload.meta.page_size,
          totalPage: payload.meta.total_page,
          totalRecord: payload.meta.total_record,
        }
      : undefined;

    return { items, meta };
  }

  private async detectFormatAMaxPages(pageSize: number, sourceUrl: string): Promise<number | null> {
    if (!this.sourceApiBaseUrl) {
      return null
    }

    const endpoint = new URL('/v1/manga/list', this.sourceApiBaseUrl)
    endpoint.searchParams.set('page', '1')
    endpoint.searchParams.set('page_size', String(Math.max(1, pageSize)))
    endpoint.searchParams.set('sort_by', 'updated_at')
    endpoint.searchParams.set('sort_order', 'desc')

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as {
      meta?: {
        total_page?: number
      }
    }

    const totalPage = payload.meta?.total_page
    if (typeof totalPage !== 'number' || !Number.isFinite(totalPage) || totalPage < 1) {
      return null
    }
    return Math.floor(totalPage)
  }

  private async fetchChapterListFromSourceApi(seriesUrl: string): Promise<Array<{ id: string; title: string; url: string }>> {
    if (!this.sourceApiBaseUrl) {
      return []
    }

    const sourceUrl = await this.resolveSourceUrl()
    if (this.isFormatB_Api()) {
      return this.fetchChapterListFormatB(seriesUrl, sourceUrl)
    }
    if (this.isFormatC_Api()) {
      return this.fetchChapterListFormatC(seriesUrl, sourceUrl)
    }
    const seriesId = new URL(seriesUrl).pathname.split('/').filter(Boolean).at(-1)
    if (!seriesId) {
      return []
    }

    const endpoint = new URL(`/v1/chapter/${seriesId}/list`, this.sourceApiBaseUrl)
    endpoint.searchParams.set('page', '1')
    endpoint.searchParams.set('page_size', '200')

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as {
      data?: Array<{
        chapter_id?: string
        chapter_number?: number
        chapter_title?: string
        thumbnail_image_url?: string
        release_date?: string
      }>
    }

    return (payload.data || [])
      .filter((item) => item.chapter_id)
      .map((item) => {
        const chapterUrl = new URL(`/chapter/${item.chapter_id}`, sourceUrl).toString()
        const numberText = item.chapter_number ? `Chapter ${item.chapter_number}` : 'Chapter'
        const title = item.chapter_title ? `${numberText} - ${item.chapter_title}` : numberText

        return {
          id: encodeURIComponent(chapterUrl),
          title,
          url: chapterUrl,
          thumbnailUrl: item.thumbnail_image_url,
          createdAt: item.release_date
        }
      })
  }

  private async fetchChapterImagesFromSourceApi(chapterUrl: string): Promise<string[]> {
    if (!this.sourceApiBaseUrl) {
      return []
    }

    const sourceUrl = await this.resolveSourceUrl()
    if (this.isFormatB_Api()) {
      return this.fetchChapterImagesFormatB(chapterUrl, sourceUrl)
    }
    const chapterId = new URL(chapterUrl).pathname.split('/').filter(Boolean).at(-1)
    if (!chapterId) {
      return []
    }

    const endpoint = new URL(`/v1/chapter/detail/${chapterId}`, this.sourceApiBaseUrl)

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as {
      data?: {
        base_url?: string
        chapter?: {
          path?: string
          data?: string[]
        }
      }
    }

    const baseUrl = payload.data?.base_url
    const chapterPath = payload.data?.chapter?.path
    const files = payload.data?.chapter?.data || []

    if (!baseUrl || !chapterPath || files.length === 0) {
      return []
    }

    return files.map((file) => new URL(`${chapterPath}${file}`, baseUrl).toString())
  }

  private isFormatB_Api(): boolean {
    return this.formatId === 'formatB'
  }

  private isFormatC_Api(): boolean {
    return this.formatId === 'formatC'
  }

  private extractFormatCMangaId(html: string): string | null {
    const patterns = [
      /manga_id\s*[:=]\s*["']?(\d+)/i,
      /data-manga-id=["'](\d+)/i,
      /id=["']manga_id["']\s+value=["'](\d+)/i,
      /postid-(\d+)/i
    ]
    for (const pattern of patterns) {
      const match = html.match(pattern)
      if (match?.[1]) return match[1]
    }
    return null
  }

  private async fetchChapterListFormatC(seriesUrl: string, sourceUrl: string): Promise<Array<{ id: string; title: string; url: string }>> {
    const pageHtml = await this.fetchHtml(seriesUrl)
    const mangaId = this.extractFormatCMangaId(pageHtml)
    if (!mangaId) {
      return []
    }

    const ajaxUrl = new URL('/wp-admin/admin-ajax.php', sourceUrl)
    const body = new URLSearchParams({
      action: 'chapter_list',
      manga_id: mangaId,
      page: '1'
    })

    const response = await fetch(ajaxUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        Origin: sourceUrl,
        Referer: seriesUrl,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      },
      body: body.toString()
    })

    if (!response.ok) {
      return []
    }

    const html = await response.text()
    const parsed = this.parser.parseChapterList(html, sourceUrl)
    return parsed.length > 0
      ? parsed
      : []
  }

  private async fetchListFormatB(
    query: Record<string, string>,
    sourceUrl: string
  ): Promise<{ items: ContentSummary[]; meta?: any }> {
    if (!this.sourceApiBaseUrl) {
      return { items: [] };
    }

    const page = Number.parseInt(query.page || '1', 10);
    const take = Number.parseInt(query.page_size || '24', 10);
    const endpoint = new URL('/series', this.sourceApiBaseUrl);
    endpoint.searchParams.set('takeChapter', '2');
    endpoint.searchParams.set('includeMeta', 'true');
    endpoint.searchParams.set('sort', 'latest');
    endpoint.searchParams.set('sortOrder', 'desc');
    endpoint.searchParams.set('page', Number.isNaN(page) || page <= 0 ? '1' : String(page));
    endpoint.searchParams.set('take', Number.isNaN(take) || take <= 0 ? '24' : String(take));
    if (query.q) {
      endpoint.searchParams.set('q', query.q);
      endpoint.searchParams.set('search', query.q);
    }

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
    });
    if (!response.ok) {
      return { items: [] };
    }

    const payload = (await response.json()) as {
      data?: Array<{
        id?: number;
        updatedAt?: string;
        title?: string;
        slug?: string;
        coverImage?: string;
        data?: {
          slug?: string;
          title?: string;
          coverImage?: string;
        };
      }>;
      meta?: {
        page?: number;
        take?: number;
        lastPage?: number;
        total?: number;
      };
    };

    const items = (payload.data || [])
      .filter((item) => (item.data?.title || item.title) && (item.data?.slug || item.id || (item as any).slug))
      .map((item) => {
        const slug = item.data?.slug?.trim() || (item as any).slug?.trim();
        const seriesPath = slug ? `/comics/${slug}` : `/series/${item.id}`;
        const seriesUrl = new URL(seriesPath, sourceUrl).toString();
        return {
          id: encodeURIComponent(seriesUrl),
          title: (item.data?.title || item.title) as string,
          url: seriesUrl,
          coverImageUrl: item.data?.coverImage || (item as any).coverImage,
          updatedAt: item.updatedAt,
        };
      });

    const meta = payload.meta
      ? {
          page: payload.meta.page,
          pageSize: payload.meta.take,
          totalPage: payload.meta.lastPage,
          totalRecord: payload.meta.total,
        }
      : undefined;

    return { items, meta };
  }

  private async detectFormatBMaxPages(pageSize: number, sourceUrl: string): Promise<number | null> {
    if (!this.sourceApiBaseUrl) {
      return null
    }

    const endpoint = new URL('/series', this.sourceApiBaseUrl)
    endpoint.searchParams.set('takeChapter', '2')
    endpoint.searchParams.set('includeMeta', 'true')
    endpoint.searchParams.set('sort', 'latest')
    endpoint.searchParams.set('sortOrder', 'desc')
    endpoint.searchParams.set('page', '1')
    endpoint.searchParams.set('take', String(Math.max(1, pageSize)))

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })
    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as {
      meta?: {
        lastPage?: number
      }
    }
    const lastPage = payload.meta?.lastPage
    if (typeof lastPage !== 'number' || !Number.isFinite(lastPage) || lastPage < 1) {
      return null
    }
    return Math.floor(lastPage)
  }

  private async fetchChapterListFormatB(
    seriesUrl: string,
    sourceUrl: string
  ): Promise<Array<{ id: string; title: string; url: string }>> {
    if (!this.sourceApiBaseUrl) {
      return []
    }

    const series = new URL(seriesUrl)
    const slugCandidate = series.searchParams.get('slug') || series.pathname.split('/').filter(Boolean).at(-1)
    if (!slugCandidate) {
      return []
    }

    const endpoint = new URL(`/series/${slugCandidate}`, this.sourceApiBaseUrl)
    endpoint.searchParams.set('takeChapter', '500')
    endpoint.searchParams.set('includeMeta', 'true')

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })
    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as {
      data?: {
        data?: {
          slug?: string
        }
        chapters?: Array<{
          id?: number
          chapterIndex?: number
          createdAt?: string
          data?: {
            title?: string | null
          }
        }>
      }
    }
    const resolvedSeriesSlug = payload.data?.data?.slug || slugCandidate
    const chapters = payload.data?.chapters || []

    return chapters
      .filter((chapter) => chapter.id !== undefined)
      .map((chapter) => {
        const chapterId = String(chapter.id)
        const chapterUrl = new URL(`/chapter/${chapterId}`, sourceUrl)
        chapterUrl.searchParams.set('series', resolvedSeriesSlug)
        const numberText = chapter.chapterIndex ? `Chapter ${chapter.chapterIndex}` : 'Chapter'
        const suffix = chapter.data?.title?.trim()
        const title = suffix ? `${numberText} - ${suffix}` : numberText
        return {
          id: encodeURIComponent(chapterUrl.toString()),
          title,
          url: chapterUrl.toString(),
          createdAt: chapter.createdAt
        }
      })
  }

  private async fetchChapterImagesFormatB(chapterUrl: string, sourceUrl: string): Promise<string[]> {
    if (!this.sourceApiBaseUrl) {
      return []
    }

    const chapter = new URL(chapterUrl)
    const chapterId = chapter.pathname.split('/').filter(Boolean).at(-1)
    const seriesSlug = chapter.searchParams.get('series')
    if (!chapterId || !seriesSlug) {
      return []
    }

    const endpoint = new URL(`/series/${seriesSlug}`, this.sourceApiBaseUrl)
    endpoint.searchParams.set('takeChapter', '500')
    endpoint.searchParams.set('includeMeta', 'true')

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Origin: sourceUrl,
        Referer: `${sourceUrl}/`,
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    })
    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as {
      data?: {
        chapters?: Array<{
          id?: number
          data?: {
            images?: string[]
          }
          dataImages?: Record<string, string> | string[]
        }>
      }
    }

    const matchedChapter = (payload.data?.chapters || []).find(
      (item) => item.id !== undefined && String(item.id) === chapterId
    )
    if (!matchedChapter) {
      return []
    }

    const fromDataImages = Array.isArray(matchedChapter.dataImages)
      ? matchedChapter.dataImages
      : Object.values(matchedChapter.dataImages || {})
    const fromData = matchedChapter.data?.images || []

    return [...new Set([...fromDataImages, ...fromData])]
      .filter((url): url is string => typeof url === 'string' && /^https?:\/\//i.test(url))
  }
}
