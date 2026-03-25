import dotenv from 'dotenv';
dotenv.config();
const portRaw = process.env.PORT;
const sourcesJsonRaw = process.env.SOURCES_JSON;
const parseList = (value) => {
    if (!value) {
        return [];
    }
    return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
};
const parseNumericRange = (rangeRaw, padWidthRaw) => {
    if (!rangeRaw) {
        return null;
    }
    const match = rangeRaw.trim().match(/^(\d+)-(\d+)$/);
    if (!match) {
        throw new Error('Probe numeric range must be in format "start-end" (e.g. "0-99")');
    }
    const start = Number.parseInt(match[1], 10);
    const end = Number.parseInt(match[2], 10);
    const padWidth = padWidthRaw ? Number.parseInt(padWidthRaw, 10) : 2;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
        throw new Error('Probe numeric range is invalid');
    }
    if (Number.isNaN(padWidth) || padWidth <= 0) {
        throw new Error('Probe pad width must be a positive integer');
    }
    return { start, end, padWidth };
};
const parseSourceUrl = (sourceUrl) => {
    return new URL(sourceUrl).toString();
};
const normalizeSource = (raw) => {
    const key = raw.key?.trim();
    if (!key) {
        throw new Error('Each source must have a non-empty "key"');
    }
    const sourceUrl = parseSourceUrl(raw.sourceUrl);
    const listFrom = (value) => {
        if (Array.isArray(value)) {
            return value.map((v) => v.trim()).filter(Boolean);
        }
        return parseList(value);
    };
    return {
        key,
        sourceUrl,
        sourceApiBaseUrl: raw.sourceApiBaseUrl?.trim() || null,
        sourceTargetRoot: raw.sourceTargetRoot?.trim() || null,
        sourceVariantPrefixes: listFrom(raw.sourceVariantPrefixes),
        sourceVariantSuffixes: listFrom(raw.sourceVariantSuffixes),
        sourceProbeLabels: listFrom(raw.sourceProbeLabels),
        sourceProbeNumericRange: parseNumericRange(raw.sourceProbeNumericRange, raw.sourceProbePadWidth?.toString())
    };
};
const loadSources = () => {
    if (sourcesJsonRaw) {
        const parsed = JSON.parse(sourcesJsonRaw);
        if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error('SOURCES_JSON must be a non-empty JSON array');
        }
        return parsed.map((item) => normalizeSource(item));
    }
    const sourceUrl = process.env.SOURCE_URL;
    if (!sourceUrl) {
        throw new Error('Missing source config. Set SOURCES_JSON or SOURCE_URL');
    }
    return [
        normalizeSource({
            key: process.env.SOURCE_KEY || 'default',
            sourceUrl,
            sourceApiBaseUrl: process.env.SOURCE_API_BASE_URL,
            sourceTargetRoot: process.env.SOURCE_TARGET_ROOT,
            sourceVariantPrefixes: process.env.SOURCE_VARIANT_PREFIXES,
            sourceVariantSuffixes: process.env.SOURCE_VARIANT_SUFFIXES,
            sourceProbeLabels: process.env.SOURCE_PROBE_LABELS,
            sourceProbeNumericRange: process.env.SOURCE_PROBE_NUMERIC_RANGE,
            sourceProbePadWidth: process.env.SOURCE_PROBE_PAD_WIDTH
        })
    ];
};
const sources = loadSources();
const sourceKeys = new Set();
for (const source of sources) {
    if (sourceKeys.has(source.key)) {
        throw new Error(`Duplicate source key: ${source.key}`);
    }
    sourceKeys.add(source.key);
}
const port = portRaw ? Number.parseInt(portRaw, 10) : 3000;
if (Number.isNaN(port) || port <= 0) {
    throw new Error('PORT must be a positive integer');
}
export const env = {
    port,
    sources,
    defaultSourceKey: sources[0].key
};
