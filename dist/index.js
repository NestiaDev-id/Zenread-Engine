import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { HttpError } from "./models/error.js";
import { env } from "./config/env.js";
import { DOMParser } from "./parsers/DOMParser.js";
import { UniversalContentAdapter } from "./providers/UniversalContentAdapter.js";
import { ImageProxyService } from "./services/ImageProxyService.js";
import { CacheService } from "./services/CacheService.js";
const app = new Hono();
app.use("*", cors());
const parser = new DOMParser();
const adaptersBySource = new Map(env.sources.map((source) => [
    source.key,
    new UniversalContentAdapter(source.sourceUrl, parser, {
        targetRoot: source.sourceTargetRoot,
        variantPrefixes: source.sourceVariantPrefixes,
        variantSuffixes: source.sourceVariantSuffixes,
        probeLabels: source.sourceProbeLabels,
        probeNumericRange: source.sourceProbeNumericRange,
    }, source.sourceApiBaseUrl),
]));
const imageProxyService = new ImageProxyService();
const cacheService = new CacheService(15);
const resolveAdapter = (sourceKey) => {
    const key = sourceKey || env.defaultSourceKey;
    const adapter = adaptersBySource.get(key);
    if (!adapter) {
        throw new HttpError(404, "SOURCE_NOT_FOUND", `Unknown source: ${key}`);
    }
    return adapter;
};
const normalizeTitle = (value) => {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
};
const mergeByTitle = (items) => {
    const grouped = new Map();
    for (const item of items) {
        const dedupeKey = normalizeTitle(item.title);
        if (!dedupeKey) {
            continue;
        }
        const existing = grouped.get(dedupeKey);
        if (existing) {
            existing.entries.push(item);
            if (!existing.coverImageUrl && item.coverImageUrl) {
                existing.coverImageUrl = item.coverImageUrl;
            }
            if (!existing.updatedAt && item.updatedAt) {
                existing.updatedAt = item.updatedAt;
            }
            continue;
        }
        grouped.set(dedupeKey, {
            dedupeKey,
            title: item.title,
            entries: [item],
            coverImageUrl: item.coverImageUrl,
            updatedAt: item.updatedAt,
        });
    }
    return Array.from(grouped.values());
};
const tokenizeTitle = (value) => {
    return normalizeTitle(value).split(" ").filter(Boolean);
};
const tokenCache = new Map();
const getTokenSet = (value) => {
    const key = normalizeTitle(value);
    const cached = tokenCache.get(key);
    if (cached) {
        return cached;
    }
    const tokens = new Set(tokenizeTitle(value));
    tokenCache.set(key, tokens);
    return tokens;
};
const jaccardSimilarity = (left, right) => {
    const leftTokens = getTokenSet(left);
    const rightTokens = getTokenSet(right);
    if (leftTokens.size === 0 || rightTokens.size === 0) {
        return 0;
    }
    let intersection = 0;
    for (const token of leftTokens) {
        if (rightTokens.has(token)) {
            intersection += 1;
        }
    }
    const union = leftTokens.size + rightTokens.size - intersection;
    return union === 0 ? 0 : intersection / union;
};
const canonicalSlug = (value) => {
    return normalizeTitle(value).replace(/\s+/g, "-");
};
const mergeMasterByFuzzyTitle = (items, threshold) => {
    const groups = [];
    for (const item of items) {
        const normalized = normalizeTitle(item.title);
        if (!normalized) {
            continue;
        }
        let selectedIndex = -1;
        let bestScore = 0;
        for (let index = 0; index < groups.length; index += 1) {
            const group = groups[index];
            const score = jaccardSimilarity(group.canonicalTitle, item.title);
            if (score > bestScore) {
                bestScore = score;
                selectedIndex = index;
            }
        }
        if (selectedIndex >= 0 && bestScore >= threshold) {
            const target = groups[selectedIndex];
            target.sources.push({
                source: item.sourceKey || "unknown",
                id: item.id,
                url: item.url,
                title: item.title,
                coverImageUrl: item.coverImageUrl,
                updatedAt: item.updatedAt,
            });
            if (!target.aliases.includes(item.title)) {
                target.aliases.push(item.title);
            }
            if (!target.coverImageUrl && item.coverImageUrl) {
                target.coverImageUrl = item.coverImageUrl;
            }
            if (!target.updatedAt && item.updatedAt) {
                target.updatedAt = item.updatedAt;
            }
            continue;
        }
        groups.push({
            id: canonicalSlug(item.title),
            canonicalTitle: item.title,
            aliases: [item.title],
            sources: [
                {
                    source: item.sourceKey || "unknown",
                    id: item.id,
                    url: item.url,
                    title: item.title,
                    coverImageUrl: item.coverImageUrl,
                    updatedAt: item.updatedAt,
                },
            ],
            coverImageUrl: item.coverImageUrl,
            updatedAt: item.updatedAt,
        });
    }
    return groups;
};
const groupMasterChapters = (chapterEntries, priority) => {
    const groups = new Map();
    for (const entry of chapterEntries) {
        for (const chapter of entry.chapters) {
            const key = normalizeTitle(chapter.title) || chapter.id;
            const existing = groups.get(key);
            const sourceRef = {
                source: entry.source,
                id: chapter.id,
                url: chapter.url,
                title: chapter.title,
            };
            if (existing) {
                existing.sources.push(sourceRef);
                continue;
            }
            groups.set(key, {
                id: key.replace(/\s+/g, "-"),
                title: chapter.title,
                primarySource: undefined,
                sources: [sourceRef],
            });
        }
    }
    const pickPriorityIndex = (source) => {
        const index = priority.indexOf(source);
        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };
    const sorted = Array.from(groups.values());
    for (const item of sorted) {
        item.sources.sort((left, right) => pickPriorityIndex(left.source) - pickPriorityIndex(right.source));
        item.primarySource = item.sources[0];
    }
    return sorted;
};
const getSourceKeys = (raw) => {
    const selected = raw
        ? raw
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : env.sources.map((source) => source.key);
    return Array.from(new Set(selected));
};
const validateSourceKeys = (keys) => {
    if (keys.length === 0) {
        throw new HttpError(400, "INVALID_SOURCES", "At least one source must be provided");
    }
    const unknown = keys.find((key) => !adaptersBySource.has(key));
    if (unknown) {
        throw new HttpError(404, "SOURCE_NOT_FOUND", `Unknown source: ${unknown}`);
    }
};
const clampPositiveInt = (valueRaw, fallback, min, max) => {
    const parsed = valueRaw ? Number.parseInt(valueRaw, 10) : fallback;
    if (Number.isNaN(parsed)) {
        return fallback;
    }
    return Math.min(Math.max(parsed, min), max);
};
const paginateItems = (items, page, limit) => {
    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * limit;
    const paginatedItems = items.slice(start, start + limit);
    return {
        paginatedItems,
        pagination: {
            page: safePage,
            limit,
            totalItems,
            totalPages,
        },
    };
};
const getClientPagination = (c) => {
    const page = clampPositiveInt(c.req.query("page"), 1, 1, 9999);
    const limit = clampPositiveInt(c.req.query("limit"), 24, 1, 100);
    return { page, limit };
};
const getCrawlOptions = (c) => {
    // Allow deep crawling for large catalogs (e.g., Komikcast > 400 pages, Shinigami > 40 pages)
    const pages = clampPositiveInt(c.req.query("pages"), 120, 1, 500);
    const pageSize = clampPositiveInt(c.req.query("pageSize") || c.req.query("page_size"), 24, 1, 200);
    const autoLastPageRaw = c.req.query("autoLastPage");
    const autoLastPage = autoLastPageRaw === undefined
        ? true
        : ["1", "true", "yes", "on"].includes(autoLastPageRaw.toLowerCase());
    return { pages, pageSize, autoLastPage };
};
const collectSourceItems = async (sourceKeys, options) => {
    const cacheKey = `collect:${sourceKeys.join(",")}:p${options.pages}:s${options.pageSize}:auto${options.autoLastPage ? "1" : "0"}`;
    const cached = cacheService.get(cacheKey);
    if (cached) {
        return cached;
    }
    const listResults = await Promise.allSettled(sourceKeys.map(async (key) => {
        const adapter = resolveAdapter(key);
        const uniqueItems = new Map();
        let hasAnyItem = false;
        let maxPages = options.pages;
        let consecutivePageErrors = 0;
        if (options.autoLastPage) {
            try {
                const detectedMaxPages = await adapter.detectMaxExplorePages(options.pageSize);
                if (typeof detectedMaxPages === "number" &&
                    Number.isFinite(detectedMaxPages) &&
                    detectedMaxPages > 0) {
                    maxPages = Math.min(options.pages, Math.floor(detectedMaxPages));
                }
            }
            catch {
                // Keep configured max page count if detection fails.
            }
        }
        for (let page = 1; page <= maxPages; page += 1) {
            let pageItems = [];
            try {
                let lastError = null;
                for (let attempt = 1; attempt <= 3; attempt += 1) {
                    try {
                        const result = await adapter.fetchExplore({
                            page: String(page),
                            page_size: String(options.pageSize),
                        });
                        pageItems = result.items;
                        lastError = null;
                        break;
                    }
                    catch (error) {
                        lastError = error;
                    }
                }
                if (lastError) {
                    throw lastError;
                }
            }
            catch (error) {
                if (page !== 1) {
                    consecutivePageErrors += 1;
                    if (consecutivePageErrors >= 5) {
                        break;
                    }
                    continue;
                }
                const fallback = await adapter.fetchLatestContent();
                pageItems = fallback.items;
                if (pageItems.length === 0) {
                    throw error;
                }
            }
            consecutivePageErrors = 0;
            if (pageItems.length === 0) {
                if (page === 1 && !hasAnyItem) {
                    const fallback = await adapter.fetchLatestContent();
                    pageItems = fallback.items;
                }
                else {
                    break;
                }
            }
            if (pageItems.length === 0) {
                break;
            }
            hasAnyItem = true;
            for (const item of pageItems) {
                if (!uniqueItems.has(item.id)) {
                    uniqueItems.set(item.id, item);
                }
            }
        }
        return Array.from(uniqueItems.values()).map((item) => ({
            ...item,
            sourceKey: key,
        }));
    }));
    const successfulSources = [];
    const failedSources = [];
    const flattenedItems = [];
    listResults.forEach((result, index) => {
        const source = sourceKeys[index];
        if (result.status === "fulfilled") {
            successfulSources.push(source);
            flattenedItems.push(...result.value);
            return;
        }
        const reason = result.reason;
        const message = reason instanceof Error
            ? reason.message
            : typeof reason === "string"
                ? reason
                : "Unknown source fetch error";
        failedSources.push({ source, error: message });
    });
    const result = { successfulSources, failedSources, flattenedItems };
    cacheService.set(cacheKey, result);
    return result;
};
const buildMasterList = async (sourceKeys, threshold, crawlOptions) => {
    validateSourceKeys(sourceKeys);
    const { successfulSources, failedSources, flattenedItems } = await collectSourceItems(sourceKeys, crawlOptions);
    if (flattenedItems.length === 0) {
        throw new HttpError(502, "ALL_SOURCES_FAILED", `All sources failed: ${failedSources.map((item) => item.source).join(", ")}`);
    }
    return {
        sources: sourceKeys,
        successfulSources,
        failedSources,
        matching: {
            strategy: "fuzzy-title",
            threshold,
        },
        items: mergeMasterByFuzzyTitle(flattenedItems, threshold),
    };
};
const getExploreQuery = (c) => {
    const queryEntries = Object.fromEntries(new URL(c.req.url).searchParams.entries());
    const normalized = {};
    for (const [key, value] of Object.entries(queryEntries)) {
        if (key === "source") {
            continue;
        }
        if (value.trim().length === 0) {
            continue;
        }
        normalized[key] = value;
    }
    return normalized;
};
const fetchUpstreamJson = async (url) => {
    const response = await fetch(url, {
        headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        },
    });
    if (!response.ok) {
        throw new Error(`Upstream request failed (${response.status}): ${url}`);
    }
    return response.json();
};
const mapShinigamiListItem = (item, sourceUrl) => {
    if (!item.manga_id || !item.title) {
        return null;
    }
    const seriesUrl = new URL(`/series/${item.manga_id}`, sourceUrl).toString();
    return {
        id: encodeURIComponent(seriesUrl),
        title: item.title,
        url: seriesUrl,
        coverImageUrl: item.cover_portrait_url || item.cover_image_url,
        updatedAt: item.updated_at,
    };
};
const mapShinigamiSliderItem = (item, sourceUrl) => {
    const targetId = item.slider_link || (item.id !== undefined ? String(item.id) : "");
    if (!targetId || !item.title) {
        return null;
    }
    const seriesUrl = new URL(`/series/${targetId}`, sourceUrl).toString();
    return {
        id: encodeURIComponent(seriesUrl),
        title: item.title,
        url: seriesUrl,
        coverImageUrl: item.background_image,
        backgroundImageUrl: item.background_image,
        charaImageUrl: item.chara_image,
        blurColor: item.blur_color,
    };
};
app.get("/", (c) => {
    return c.json({
        name: "Universal Content Reader API",
        status: "ok",
        defaultSource: env.defaultSourceKey,
        sources: env.sources.map((source) => source.key),
        sourceConfigs: env.sources.map((source) => ({
            key: source.key,
            sourceUrl: source.sourceUrl,
            sourceTargetRoot: source.sourceTargetRoot,
        })),
        endpoints: [
            "GET /api/list",
            "GET /api/list?source=<key>",
            "GET /api/list/:source",
            "GET /api/list/all",
            "GET /api/master/list?sources=<k1,k2,k3>&threshold=0.6",
            "GET /api/master/:masterId/chapters?sources=<k1,k2,k3>&priority=<k1,k2,k3>",
            "GET /api/master/:masterId/chapter/:chapterId/images?priority=<k1,k2,k3>",
            "GET /api/explore",
            "GET /api/explore?source=<key>&page=1&search=<keyword>&genre=<genre>&year=<year>",
            "GET /api/explore/:source?page=1&search=<keyword>&genre=<genre>&year=<year>",
            "GET /api/series/:id/chapters?source=<key>",
            "GET /api/series/:source/:id/chapters",
            "GET /api/chapter/:id",
            "GET /api/chapter/:id?source=<key>",
            "GET /api/chapter/:source/:id",
            "GET /api/proxy?url=<image-url>",
        ],
    });
});
app.get("/api/list", async (c) => {
    const source = c.req.query("source");
    const adapter = resolveAdapter(source);
    const result = await adapter.fetchLatestContent();
    return c.json(result);
});
app.get("/api/list/all", async (c) => {
    const uniqueKeys = getSourceKeys(c.req.query("sources"));
    const crawlOptions = getCrawlOptions(c);
    const { page, limit } = getClientPagination(c);
    validateSourceKeys(uniqueKeys);
    const { successfulSources, failedSources, flattenedItems } = await collectSourceItems(uniqueKeys, crawlOptions);
    if (flattenedItems.length === 0) {
        throw new HttpError(502, "ALL_SOURCES_FAILED", `All sources failed: ${failedSources.map((item) => item.source).join(", ")}`);
    }
    const allItems = mergeByTitle(flattenedItems);
    const { paginatedItems, pagination } = paginateItems(allItems, page, limit);
    const aggregated = {
        sources: uniqueKeys,
        successfulSources,
        failedSources,
        dedupe: "title",
        pagination,
        items: paginatedItems,
    };
    return c.json(aggregated);
});
app.get("/api/master/list", async (c) => {
    const uniqueKeys = getSourceKeys(c.req.query("sources"));
    const crawlOptions = getCrawlOptions(c);
    const { page, limit } = getClientPagination(c);
    const thresholdRaw = c.req.query("threshold");
    const thresholdParsed = thresholdRaw ? Number.parseFloat(thresholdRaw) : 0.6;
    const threshold = Number.isNaN(thresholdParsed)
        ? 0.6
        : Math.min(Math.max(thresholdParsed, 0), 1);
    const fullResponse = await buildMasterList(uniqueKeys, threshold, crawlOptions);
    const { paginatedItems, pagination } = paginateItems(fullResponse.items, page, limit);
    const response = {
        sources: fullResponse.sources,
        successfulSources: fullResponse.successfulSources,
        failedSources: fullResponse.failedSources,
        matching: fullResponse.matching,
        pagination,
        items: paginatedItems,
    };
    return c.json(response);
});
app.get("/api/master/:masterId/chapters", async (c) => {
    const masterId = c.req.param("masterId");
    const priority = getSourceKeys(c.req.query("priority"));
    const requestedSources = getSourceKeys(c.req.query("sources"));
    const sourceUniverse = requestedSources.length > 0
        ? requestedSources
        : env.sources.map((source) => source.key);
    const thresholdRaw = c.req.query("threshold");
    const thresholdParsed = thresholdRaw ? Number.parseFloat(thresholdRaw) : 0.6;
    const threshold = Number.isNaN(thresholdParsed)
        ? 0.6
        : Math.min(Math.max(thresholdParsed, 0), 1);
    const crawlOptions = getCrawlOptions(c);
    const masterList = await buildMasterList(sourceUniverse, threshold, crawlOptions);
    const masterItem = masterList.items.find((item) => item.id === masterId);
    if (!masterItem) {
        throw new HttpError(404, "MASTER_NOT_FOUND", `Unknown master id: ${masterId}`);
    }
    const orderedPriority = priority.length > 0 ? priority : sourceUniverse;
    const chapterResults = await Promise.allSettled(masterItem.sources.map(async (sourceRef) => {
        const adapter = resolveAdapter(sourceRef.source);
        const result = await adapter.fetchSeriesChapters(sourceRef.id);
        return {
            source: sourceRef.source,
            chapters: result.chapters,
        };
    }));
    const availableChapterEntries = [];
    for (const result of chapterResults) {
        if (result.status === "fulfilled") {
            availableChapterEntries.push(result.value);
        }
    }
    const response = {
        masterId,
        canonicalTitle: masterItem.canonicalTitle,
        priority: orderedPriority,
        chapters: groupMasterChapters(availableChapterEntries, orderedPriority),
    };
    return c.json(response);
});
app.get("/api/master/:masterId/chapter/:chapterId/images", async (c) => {
    const masterId = c.req.param("masterId");
    const chapterId = c.req.param("chapterId");
    const priority = getSourceKeys(c.req.query("priority"));
    const sourceUniverse = env.sources.map((source) => source.key);
    const crawlOptions = getCrawlOptions(c);
    const masterList = await buildMasterList(sourceUniverse, 0.6, crawlOptions);
    const masterItem = masterList.items.find((item) => item.id === masterId);
    if (!masterItem) {
        throw new HttpError(404, "MASTER_NOT_FOUND", `Unknown master id: ${masterId}`);
    }
    const orderedPriority = priority.length > 0 ? priority : sourceUniverse;
    const chapterResults = await Promise.allSettled(masterItem.sources.map(async (sourceRef) => {
        const adapter = resolveAdapter(sourceRef.source);
        const result = await adapter.fetchSeriesChapters(sourceRef.id);
        return {
            source: sourceRef.source,
            chapters: result.chapters,
        };
    }));
    const availableChapterEntries = [];
    for (const result of chapterResults) {
        if (result.status === "fulfilled") {
            availableChapterEntries.push(result.value);
        }
    }
    const masterChapters = {
        masterId,
        canonicalTitle: masterItem.canonicalTitle,
        priority: orderedPriority,
        chapters: groupMasterChapters(availableChapterEntries, orderedPriority),
    };
    const chapter = masterChapters.chapters.find((item) => item.id === chapterId);
    if (!chapter) {
        throw new HttpError(404, "MASTER_CHAPTER_NOT_FOUND", `Unknown chapter id: ${chapterId}`);
    }
    const orderedSources = chapter.sources.slice().sort((left, right) => {
        const leftIndex = masterChapters.priority.indexOf(left.source);
        const rightIndex = masterChapters.priority.indexOf(right.source);
        const safeLeft = leftIndex === -1 ? Number.MAX_SAFE_INTEGER : leftIndex;
        const safeRight = rightIndex === -1 ? Number.MAX_SAFE_INTEGER : rightIndex;
        return safeLeft - safeRight;
    });
    const attempts = [];
    for (const sourceRef of orderedSources) {
        try {
            const adapter = resolveAdapter(sourceRef.source);
            const chapterImages = await adapter.fetchChapterImages(sourceRef.id);
            if (chapterImages.images.length > 0) {
                attempts.push({ source: sourceRef.source, success: true });
                const response = {
                    masterId,
                    chapterId,
                    chosenSource: sourceRef.source,
                    attemptedSources: attempts,
                    images: chapterImages.images,
                };
                return c.json(response);
            }
            attempts.push({
                source: sourceRef.source,
                success: false,
                error: "Empty image list",
            });
        }
        catch (error) {
            attempts.push({
                source: sourceRef.source,
                success: false,
                error: error instanceof Error
                    ? error.message
                    : "Unknown chapter image error",
            });
        }
    }
    throw new HttpError(502, "MASTER_CHAPTER_IMAGES_FAILED", `No chapter images available for ${masterId}/${chapterId}`);
});
app.get("/api/list/:source", async (c) => {
    const source = c.req.param("source");
    const adapter = resolveAdapter(source);
    const result = await adapter.fetchLatestContent();
    return c.json(result);
});
app.get("/api/shinigami/home", async (c) => {
    const shinigamiSource = env.sources.find((source) => source.key === "shinigami") || env.sources[0];
    const sourceUrl = shinigamiSource.sourceUrl;
    const failed = [];
    const listPageSize = clampPositiveInt(c.req.query("page_size"), 24, 1, 200);
    const [sliderResult, latestResult] = await Promise.allSettled([
        fetchUpstreamJson("https://slider.shinigami.io/v1/slider/explore-1"),
        fetchUpstreamJson(`https://api.shngm.io/v1/manga/list?page=1&page_size=${listPageSize}&sort_by=updated_at&sort_order=desc`),
    ]);
    const sliderItems = sliderResult.status === "fulfilled"
        ? (sliderResult.value.data || [])
            .map((item) => mapShinigamiSliderItem(item, sourceUrl))
            .filter((item) => item !== null)
        : [];
    const latestItems = latestResult.status === "fulfilled"
        ? (latestResult.value.data || [])
            .map((item) => mapShinigamiListItem(item, sourceUrl))
            .filter((item) => item !== null)
        : [];
    const exploreList1Items = latestItems.slice(0, 12);
    const exploreList2Items = latestItems.slice(12, 24);
    if (sliderResult.status === "rejected") {
        failed.push({
            source: "slider",
            error: sliderResult.reason instanceof Error
                ? sliderResult.reason.message
                : "Unknown slider fetch error",
        });
    }
    if (latestResult.status === "rejected") {
        failed.push({
            source: "latest",
            error: latestResult.reason instanceof Error
                ? latestResult.reason.message
                : "Unknown latest fetch error",
        });
    }
    if (sliderItems.length === 0 &&
        latestItems.length === 0) {
        throw new HttpError(502, "SHINIGAMI_HOME_FETCH_FAILED", "Failed to load Shinigami home sections");
    }
    return c.json({
        source: shinigamiSource.key,
        failed,
        slider: sliderItems,
        sections: {
            exploreList1: exploreList1Items,
            exploreList2: exploreList2Items,
            latest: latestItems,
        },
    });
});
app.get("/api/explore", async (c) => {
    const source = c.req.query("source");
    const adapter = resolveAdapter(source);
    const query = getExploreQuery(c);
    const result = await adapter.fetchExplore(query);
    return c.json(result);
});
app.get("/api/explore/:source", async (c) => {
    const source = c.req.param("source");
    const adapter = resolveAdapter(source);
    const query = getExploreQuery(c);
    const result = await adapter.fetchExplore(query);
    return c.json(result);
});
app.get("/api/chapter/:id", async (c) => {
    const source = c.req.query("source");
    const adapter = resolveAdapter(source);
    const id = c.req.param("id");
    const result = await adapter.fetchChapterImages(id);
    return c.json(result);
});
app.get("/api/series/:id/chapters", async (c) => {
    const source = c.req.query("source");
    const adapter = resolveAdapter(source);
    const id = c.req.param("id");
    const result = await adapter.fetchSeriesChapters(id);
    return c.json(result);
});
app.get("/api/series/:source/:id/chapters", async (c) => {
    try {
        const { source, id } = c.req.param();
        const decodedId = decodeURIComponent(id);
        const adapter = resolveAdapter(source);
        const chapters = await adapter.fetchSeriesChapters(decodedId);
        return c.json(chapters);
    }
    catch (error) {
        if (error instanceof HttpError) {
            return c.json({ error: error.code, message: error.message }, error.status);
        }
        return c.json({ error: "FAILED_TO_FETCH_SERIES_CHAPTERS_EXT_SRC" }, 500);
    }
});
app.get("/api/series/:source/:id/detail", async (c) => {
    try {
        const { source, id } = c.req.param();
        const decodedId = decodeURIComponent(id);
        const adapter = resolveAdapter(source);
        const detail = await adapter.fetchSeriesDetail(decodedId);
        return c.json(detail);
    }
    catch (error) {
        if (error instanceof HttpError) {
            return c.json({ error: error.code, message: error.message }, error.status);
        }
        return c.json({ error: "FAILED_TO_FETCH_SERIES_DETAIL" }, 500);
    }
});
app.get("/api/chapter/:source/:id", async (c) => {
    const source = c.req.param("source");
    const adapter = resolveAdapter(source);
    const id = c.req.param("id");
    const result = await adapter.fetchChapterImages(id);
    return c.json(result);
});
app.get("/api/proxy", async (c) => {
    const url = c.req.query("url");
    const response = await imageProxyService.streamImage(url);
    return response;
});
app.notFound((c) => {
    const payload = {
        error: "NOT_FOUND",
        message: `Route ${c.req.path} not found`,
        status: 404,
    };
    return c.json(payload, 404);
});
app.onError((err, c) => {
    if (err instanceof HttpError) {
        const payload = {
            error: err.code,
            message: err.message,
            status: err.status,
        };
        const status = err.status >= 400 && err.status < 600 ? err.status : 500;
        return c.json(payload, status);
    }
    console.error(err);
    const payload = {
        error: "INTERNAL_SERVER_ERROR",
        message: "Unexpected server error",
        status: 500,
    };
    return c.json(payload, 500);
});
serve({
    fetch: app.fetch,
    port: env.port,
}, (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
});
