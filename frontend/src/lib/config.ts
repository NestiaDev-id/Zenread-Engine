import type { UserProfile } from '../types/app'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000'
export const DEFAULT_SOURCE = import.meta.env.VITE_DEFAULT_SOURCE?.trim() || 'auto'
export const APP_NAME = import.meta.env.VITE_APP_NAMA?.trim() || 'ZenRead'
export const SOURCE_KEYS = import.meta.env.VITE_SOURCE_KEYS?.trim() || ''
export const AGGREGATE_PAGES = Number.parseInt(import.meta.env.VITE_AGGREGATE_PAGES || '5', 10)
export const AGGREGATE_PAGE_SIZE = Number.parseInt(import.meta.env.VITE_AGGREGATE_PAGE_SIZE || '24', 10)

export const INITIAL_PROFILE: UserProfile = {
  username: 'Reader',
  avatar: 'https://picsum.photos/seed/avatar/200',
  watchlist: [],
  history: [],
  preferences: {
    notifications: true,
    autoPlay: true,
    highQuality: false
  }
}
