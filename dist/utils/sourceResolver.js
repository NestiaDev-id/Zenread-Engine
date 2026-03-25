import { HttpError } from '../models/error.js';
export const isAllowedTargetHost = (host, options) => {
    const normalizedHost = host.toLowerCase().replace(/\.$/, '');
    const targetRoot = options.targetRoot?.toLowerCase().replace(/\.$/, '');
    if (!targetRoot) {
        return true;
    }
    if (normalizedHost === targetRoot) {
        return true;
    }
    if (!normalizedHost.endsWith(`.${targetRoot}`)) {
        return false;
    }
    const prefixPart = normalizedHost.slice(0, normalizedHost.length - targetRoot.length - 1);
    return prefixPart.length > 0;
};
export const buildVariantCandidates = (options, protocol = 'https:') => {
    const targetRoot = options.targetRoot?.toLowerCase().replace(/\.$/, '');
    if (!targetRoot) {
        return [];
    }
    const candidates = new Set();
    for (const prefix of options.variantPrefixes) {
        const cleanedPrefix = prefix.trim().toLowerCase();
        if (!cleanedPrefix) {
            continue;
        }
        candidates.add(`${protocol}//${cleanedPrefix}.${targetRoot}/`);
    }
    for (const suffix of options.variantSuffixes) {
        const cleanedSuffix = suffix.trim().toLowerCase();
        if (!cleanedSuffix) {
            continue;
        }
        const firstDot = targetRoot.indexOf('.');
        if (firstDot <= 0) {
            continue;
        }
        const base = targetRoot.slice(0, firstDot);
        const tld = targetRoot.slice(firstDot);
        candidates.add(`${protocol}//${base}${cleanedSuffix}${tld}/`);
    }
    for (const label of options.probeLabels) {
        const cleanedLabel = label.trim().toLowerCase();
        if (!cleanedLabel) {
            continue;
        }
        candidates.add(`${protocol}//${cleanedLabel}.${targetRoot}/`);
    }
    if (options.probeNumericRange) {
        const { start, end, padWidth } = options.probeNumericRange;
        for (let value = start; value <= end; value += 1) {
            const label = String(value).padStart(padWidth, '0');
            candidates.add(`${protocol}//${label}.${targetRoot}/`);
        }
    }
    return [...candidates];
};
export const ensureValidResolvedSource = (url, options) => {
    const parsed = new URL(url);
    if (!isAllowedTargetHost(parsed.hostname, options)) {
        throw new HttpError(502, 'SOURCE_RESOLUTION_INVALID_DOMAIN', `Resolved source host is not allowed: ${parsed.hostname}`);
    }
};
