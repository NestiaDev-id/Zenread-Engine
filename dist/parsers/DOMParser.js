import { load } from 'cheerio';
import { resolveUrl, urlToId } from '../utils/url.js';
export class DOMParser {
    parseContentList(html, baseUrl) {
        const $ = load(html);
        const results = [];
        const seen = new Set();
        const candidateAnchors = $('a[href*="/series/"], a[href*="/manga/"], a[href*="/comic/"], a[href*="/comics/"], a[href*="/projects/"]');
        candidateAnchors.each((_, element) => {
            const href = $(element).attr('href');
            if (!href) {
                return;
            }
            const url = resolveUrl(href, baseUrl);
            const pathname = new URL(url).pathname;
            const isSeriesPath = /^\/series\/[^/]+\/?$/i.test(pathname) ||
                /^\/manga\/[^/]+\/?$/i.test(pathname) ||
                /^\/comic\/[^/]+\/?$/i.test(pathname) ||
                /^\/comics\/[^/]+\/?$/i.test(pathname);
            if (!isSeriesPath) {
                return;
            }
            if (seen.has(url)) {
                return;
            }
            seen.add(url);
            const pathTail = pathname.split('/').filter(Boolean).at(-1) || 'unknown';
            const titleText = $(element).attr('title')?.trim() ||
                $(element).attr('aria-label')?.trim() ||
                $(element).find('h1, h2, h3, h4, [class*="title"]').first().text().trim() ||
                $(element).find('img').first().attr('alt')?.trim() ||
                pathTail.replace(/[-_]+/g, ' ');
            const imageUrl = $(element).find('img').first().attr('src') ||
                $(element).find('img').first().attr('data-src') ||
                $(element).find('img').first().attr('data-lazy-src');
            const updatedAt = $(element).find('time').first().attr('datetime')?.trim() ||
                $(element).find('.date, .updated, .time').first().text().trim() ||
                undefined;
            results.push({
                id: urlToId(url),
                title: titleText,
                url,
                coverImageUrl: imageUrl ? resolveUrl(imageUrl, baseUrl) : undefined,
                updatedAt: updatedAt || undefined
            });
        });
        return results;
    }
    parseExploreMetadata(html, query) {
        const $ = load(html);
        const page = Number.parseInt(query.page || '1', 10);
        const safePage = Number.isNaN(page) || page <= 0 ? 1 : page;
        const nextPage = safePage + 1;
        const hasNextByLink = $(`a[href*="page=${nextPage}"]`).length > 0;
        return {
            page: safePage,
            hasNextPage: hasNextByLink
        };
    }
    parseChapterImages(html, chapterUrl) {
        const $ = load(html);
        const images = new Set();
        const appendImage = (rawUrl) => {
            if (!rawUrl) {
                return;
            }
            const resolved = resolveUrl(rawUrl, chapterUrl);
            if (!/\.(jpg|jpeg|png|webp|gif|avif)(\?|$)/i.test(resolved)) {
                return;
            }
            images.add(resolved);
        };
        $('img').each((_, element) => {
            const src = $(element).attr('src') || $(element).attr('data-src') || $(element).attr('data-lazy-src');
            appendImage(src);
        });
        $('script').each((_, element) => {
            const scriptContent = $(element).html() || '';
            const absoluteMatches = scriptContent.match(/https?:\/\/[^"'\\\s]+?\.(jpg|jpeg|png|webp|gif|avif)(\?[^"'\\\s]*)?/gi);
            const relativeMatches = scriptContent.match(/\/[^"'\\\s]+?\.(jpg|jpeg|png|webp|gif|avif)(\?[^"'\\\s]*)?/gi);
            for (const matched of absoluteMatches || []) {
                appendImage(matched);
            }
            for (const matched of relativeMatches || []) {
                appendImage(matched);
            }
        });
        return [...images];
    }
    parseChapterList(html, baseUrl) {
        const $ = load(html);
        const results = [];
        const seen = new Set();
        $('a[href*="/chapter/"], a[href*="-chapter-"], a[href*="/read/"]').each((_, element) => {
            const href = $(element).attr('href');
            if (!href) {
                return;
            }
            const url = resolveUrl(href, baseUrl);
            const pathname = new URL(url).pathname;
            const isChapterPath = /^\/chapter\/[^/]+\/?$/i.test(pathname) ||
                /-chapter-\d+/i.test(pathname) ||
                /^\/read\/[^/]+/i.test(pathname);
            if (!isChapterPath) {
                return;
            }
            const title = $(element).attr('title')?.trim() ||
                $(element).attr('aria-label')?.trim() ||
                $(element).find('h1, h2, h3, h4, [class*="title"]').first().text().trim() ||
                $(element).text().trim() ||
                pathname.split('/').filter(Boolean).at(-1)?.replace(/[-_]+/g, ' ') ||
                'Chapter';
            if (seen.has(url)) {
                return;
            }
            seen.add(url);
            results.push({
                id: urlToId(url),
                title,
                url
            });
        });
        return results;
    }
    extractExternalLinks(html, baseUrl) {
        const $ = load(html);
        const base = new URL(baseUrl);
        const candidates = [];
        const seen = new Set();
        $('a').each((_, element) => {
            const href = $(element).attr('href');
            if (!href) {
                return;
            }
            const resolved = resolveUrl(href, baseUrl);
            const target = new URL(resolved);
            if (!/^https?:$/i.test(target.protocol) || target.origin === base.origin) {
                return;
            }
            if (seen.has(resolved)) {
                return;
            }
            const anchorText = ($(element).attr('title') || $(element).text()).toLowerCase();
            let score = 0;
            if (anchorText.includes('website') || anchorText.includes('official')) {
                score += 10;
            }
            if (anchorText.includes('read') || anchorText.includes('baca')) {
                score += 5;
            }
            if (anchorText.includes('manga') || anchorText.includes('komik') || anchorText.includes('manhwa')) {
                score += 3;
            }
            seen.add(resolved);
            candidates.push({ url: resolved, score });
        });
        candidates.sort((a, b) => b.score - a.score);
        return candidates.map((item) => item.url);
    }
    isLikelyContentPage(html) {
        const $ = load(html);
        const imageCount = $('img').length;
        const linkCount = $('a').length;
        const pageText = $('body').text().toLowerCase();
        if (imageCount >= 5 || linkCount >= 30) {
            return true;
        }
        return (pageText.includes('chapter') ||
            pageText.includes('komik') ||
            pageText.includes('manga') ||
            pageText.includes('manhwa') ||
            pageText.includes('manhua'));
    }
}
