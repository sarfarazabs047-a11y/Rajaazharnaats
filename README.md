# Raja Azhar Islamic Companion

A responsive, client-side Islamic lifestyle companion for RajaAzhar.com, built with React, Vite, Tailwind CSS, and Lucide React.

## Development

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

Vite writes the static production site to `dist/`. The `wrangler.jsonc` configuration deploys this directory as Cloudflare Workers static assets: exact files are served before the SPA fallback, and unknown paths fall back to `index.html`. Deploy with Wrangler using `npx wrangler deploy`. The sitemap and robots file have explicit XML and plain-text content types.

## Features

- Persistent digital tasbeeh with custom dhikr, selectable targets, and keyboard support.
- Daily prayer times from Aladhan, using browser geolocation or city search, plus countdowns and optional browser notifications.
- Qibla bearing and great-circle distance calculations, with optional device compass support.
- Azhar Raja kalam highlights, a Hijri calendar with upcoming dates, and rotating hadith and sunnah reminders.
- Responsive layout, persisted light/dark theme, and Cloudflare Pages security headers.

Prayer-time and city-search features require an internet connection to the Aladhan API. Geolocation and device-compass permissions require a secure context (HTTPS or localhost). Browser notifications require notification permission.
