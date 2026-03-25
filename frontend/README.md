# ZenRead: Modern Content Interface

> [!IMPORTANT]
> **Disclaimer**: This project is for educational purposes only, focusing on API integration, image proxying, and UI/UX performance. All content belongs to their respective owners.

A modern, responsive, and high-performance web application interface for the **ZenRead** aggregation engine. Built with **React**, **Vite**, and **Tailwind CSS**, designed for seamless content consumption across multiple devices.

## ✨ Key Features

- **Unified Home Feed**: Aggregates content from multiple providers in a single, clean interface.
- **Smart Search & Filters**: Built-in support for provider-specific exploration and global title searching.
- **Optimized Reader Mode**: Clean, immersive reading experience with infinite scrolling and priority fallback between sources.
- **Server-Side Pagination**: High-speed content loading using optimized backend pagination.
- **Real-Time Source Management**: Seamlessly switch between different sources (e.g., `src_primary`, `src_secondary`).

## 🛠️ Tech Stack

- **Frontend**: [React 18](https://reactjs.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [Shadcn UI](https://ui.shadcn.com/) (Lucide Icons)
- **Networking**: [Axios](https://axios-http.com/) / Fetch API

## ⚙️ Frontend Configuration

Create a `.env` file in the `frontend/` directory based on `.env.example`:

```env
VITE_APP_NAMA=ZenRead
VITE_API_BASE_URL=http://localhost:3000

# Optional: Default source key from backend
# VITE_DEFAULT_SOURCE=src_primary

# Aggregated feed configuration
VITE_SOURCE_KEYS=src_primary,src_secondary
VITE_AGGREGATE_PAGES=50
VITE_AGGREGATE_PAGE_SIZE=24
```

- `VITE_APP_NAMA`: Customizes the brand name displayed in the UI.
- `VITE_SOURCE_KEYS`: Comma-separated keys that match your backend `SOURCES_JSON`.

## 🏃 Run Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```
---
Built with ❤️ by Me.