interface CacheEntry<T> {
  data: T
  expiresAt: number
}

export class CacheService {
  private store = new Map<string, CacheEntry<unknown>>()
  private defaultTtlMs: number

  constructor(defaultTtlMinutes = 15) {
    this.defaultTtlMs = defaultTtlMinutes * 60 * 1000
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key)
    if (!entry) {
      return null
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }
    return entry.data as T
  }

  set<T>(key: string, data: T, ttlMs?: number): void {
    this.store.set(key, {
      data,
      expiresAt: Date.now() + (ttlMs ?? this.defaultTtlMs)
    })
  }

  has(key: string): boolean {
    return this.get(key) !== null
  }

  invalidate(key: string): void {
    this.store.delete(key)
  }

  clear(): void {
    this.store.clear()
  }

  get size(): number {
    return this.store.size
  }
}
