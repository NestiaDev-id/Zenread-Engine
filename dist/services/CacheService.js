export class CacheService {
    store = new Map();
    defaultTtlMs;
    constructor(defaultTtlMinutes = 15) {
        this.defaultTtlMs = defaultTtlMinutes * 60 * 1000;
    }
    get(key) {
        const entry = this.store.get(key);
        if (!entry) {
            return null;
        }
        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }
        return entry.data;
    }
    set(key, data, ttlMs) {
        this.store.set(key, {
            data,
            expiresAt: Date.now() + (ttlMs ?? this.defaultTtlMs)
        });
    }
    has(key) {
        return this.get(key) !== null;
    }
    invalidate(key) {
        this.store.delete(key);
    }
    clear() {
        this.store.clear();
    }
    get size() {
        return this.store.size;
    }
}
