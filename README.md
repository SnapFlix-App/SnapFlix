<div align="center">

<img src="./snapflix.png" alt="SnapFlix Banner" width="180" />

# 🎬 SnapFlix

**A modern, fast, multi-source streaming web app for Movies, TV Shows & Anime.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![HLS](https://img.shields.io/badge/HLS.js-Multi--Audio-E50914?style=for-the-badge)](https://github.com/video-dev/hls.js/)
[![OpenNext](https://img.shields.io/badge/OpenNext-Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://opennext.js.org/)

[Live Demo](https://snapflix.indevs.in) • [Report Bug](https://github.com/SnapFlix-App/SnapFlix/issues) • [Request Feature](https://github.com/SnapFlix-App/SnapFlix/issues)

</div>

---

## ✨ Features

### 🎥 Next-Gen `MoviWebPlayer`
- **Multi-Engine HLS & MSE Playback** — Powered by patched `movi-player` (`hls.js` + `shaka` + native fallback).
- **Dynamic Multi-Audio Switching** — Supports both external `#EXT-X-MEDIA` audio renditions and muxed MPEG-TS multi-audio PID streams in the browser (Hindi, English, Tamil, Telugu, and any available language).
- **Smart Quality Selection** — Defaults to `Auto` with live resolution readout (`1080p`, `720p`, `480p`, etc.) and manual quality locking.
- **Clean Subtitle Control** — Subtitles stay **OFF by default**, with deduplicated WebVTT cue rendering and instant toggle/clear.
- **Gesture & Keyboard Controls**
  - `ArrowRight` / `ArrowLeft` → Seek **+10s / -10s**
  - **Double-tap** right / left half → Seek **+10s / -10s**
  - **Press & hold** → **2× playback speed** while held
- **Netflix / Prime Style Next Episode Popup** — Appears 10s before episode end with a smooth `#E50914` countdown bar, true **season rollover** (`S{n+1} E1`), and respects the in-player **Auto play** toggle.
- **Fast-Buffer Tuning** — `startFragPrefetch`, 60s–180s forward buffer, fast seek recovery, and background next-episode pre-resolution 20s before end.
- **Mobile-First Responsive UI** — Compact portrait controls with auto-landscape fullscreen rotation; Back button exits fullscreen back to portrait before navigating away.

### 📺 Discovery & Anime Support
- **TMDB-Powered Catalog** — Rich metadata, IMDb ratings, logos, backdrops, recommendations, and cast info.
- **AniList Season Grouping** — Automatically splits single-season anime dumps into true **Season 1 / Season 2 / Season 3** groups using AniList GraphQL (`/api/anime/seasons`), filtering out unreleased episodes.
- **Persistent Watch History** — Resume where you left off across Movies, TV Shows, and Anime.
- **Embed Ready** — Clean `/embed/movie/[id]` and `/embed/tv/[id]/[season]/[episode]` routes.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16.5 (App Router, Turbopack) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Player** | Patched `movi-player` (`hls.js`, WebVTT, Canvas/WebGL) |
| **Metadata** | TMDB API + AniList GraphQL |
| **Auth / History** | Supabase |
| **Deployment** | OpenNext + Cloudflare / VPS (PM2) |

---

## 📁 Project Structure

```text
SnapFlix-Web/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── anime/seasons/     # AniList season-grouping endpoint
│   │   │   ├── tmdb/              # TMDB proxy routes
│   │   │   ├── subtitles/         # Subtitle search & download
│   │   │   └── player/            # Watch history persistence
│   │   ├── watch/                 # Movie, TV & Anime watch pages
│   │   ├── embed/                 # Embeddable player routes
│   │   ├── movie/[id]/            # Movie detail pages
│   │   ├── tv/[id]/               # TV / Anime detail pages
│   │   ├── discover/              # Browse & filter catalog
│   │   └── search/                # Global search
│   ├── components/
│   │   ├── player/
│   │   │   └── MoviWebPlayer.tsx  # Custom SnapFlix MoviPlayer wrapper
│   │   └── ui/                    # Reusable layout & media components
│   └── types/
│       └── movi-player.d.ts       # Custom element type definitions
├── public/                        # Static assets & icons
├── snapflix.png                   # HD hero banner
└── next.config.ts
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Installation

```bash
# Clone the repository
git clone https://github.com/SnapFlix-App/SnapFlix.git
cd SnapFlix

# Install dependencies
npm install

# Configure environment variables
cp .env.local.example .env.local
```

### Development

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
```

---

## 📄 License

**Proprietary Software — All Rights Reserved.**  
Copyright (c) 2026 **Farhan Ansari**. See [LICENSE](./LICENSE.md) for full terms and conditions.
