# ZenRead: Modular Content Aggregation Engine

> [!IMPORTANT]
> **Disclaimer**: This project is for educational purposes only, focusing on API integration, image proxying, and UI/UX performance. All content belongs to their respective owners.

High-performance, modular content aggregator and API gateway built with **Hono** and **Node.js**. This backend provides a unified interface for scraping, proxying, and deduplicating content from multiple upstream providers.

## 🚀 Key Features

- **Multi-Source Aggregation**: Seamlessly merge content from multiple providers into a single, deduplicated master list.
- **Provider Abstraction**: A "Format-based" adapter architecture that separates scraping logic from specific domain names.
- **Dynamic Latency Optimization**: Intelligent pagination that calculates exactly how many pages to fetch from upstreams based on client requests.
- **Concurrent Batch Fetching**: High-speed parallel scraping using `Promise.allSettled` with configurable batch sizes.
- **Streaming Image Proxy**: Secure, memory-efficient image proxying that bypasses Referer-based hotlink protections.
- **Jaccard Fuzzy Matching**: Advanced title normalization and fuzzy matching for consistent cross-source content ID mapping.

## 🛠️ Tech Stack

- **Runtime**: Node.js (Latest LTS)
- **Framework**: [Hono](https://hono.dev/)
- **Language**: TypeScript
- **Parser**: Custom DOM Parser (Lightweight & Fast)
- **Environment**: Dotenv for secure provider configuration

## ⚙️ Backend Configuration

The engine uses a secure "Deep Obfuscation" strategy. No provider domains are hardcoded in the source code; all targets are injected via environment variables.

### Environment Setup (`.env`)

Create a `.env` file in the root directory based on `.env.example`:

```env
PORT=3000

# Primary Configuration (JSON Array Mode)
SOURCES_JSON=[
  {
    "key": "src_primary",
    "sourceUrl": "https://hub1.tld/",
    "sourceApiBaseUrl": "https://api1.tld/",
    "formatId": "formatA"
  },
  {
    "key": "src_secondary",
    "sourceUrl": "https://hub2.tld/",
    "formatId": "formatB"
  }
]
```

#### Field Explanations:
- `key`: Unique identifier for the source (used in API queries).
- `formatId`: Internal parsing logic selector (`formatA`, `formatB`, etc.).
- `sourceUrl`: Base URL for the HTML-based hub.
- `sourceApiBaseUrl`: (Optional) Base URL for direct JSON API access.

## 🚦 API Endpoints

### Content Discovery
- `GET /api/list/all?sources=src_primary,src_secondary&page=1&limit=24`
  - Fetches and aggregates latest content from multiple sources with cross-source deduplication.
- `GET /api/explore/:source?page=1&search=keyword&genre=action`
  - Advanced search and filtering for a specific provider.

### Content Details
- `GET /api/master/list/:id/chapters`
  - Retrieves a unified list of chapters for a content ID across all available providers.
- `GET /api/chapter/:id`
  - Fetches image arrays for a specific chapter ID (Base64 URL format supported).

### Utility
- `GET /api/proxy?url=<image_url>`
  - Proxies images with necessary headers (Referer, User-Agent) to avoid 403 Forbidden errors.

## 🏃 Run Locally

```bash
# Install dependencies
npm install

# Start development server (auto-reload)
npm run dev

# Build for production
npm run build
```

---
Built with ❤️ by Me.
