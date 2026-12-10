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

Vite writes the static production site to `dist/`. The `wrangler.jsonc` configuration runs `src/worker.js` before static asset handling; it serves `/sitemap.xml` and `/robots.txt` directly and delegates other requests to the `ASSETS` binding, with unknown paths falling back to `index.html`. Deploy with Wrangler using `npx wrangler deploy`.

## Features

- Persistent digital tasbeeh with custom dhikr, selectable targets, and keyboard support.
- Daily prayer times from Aladhan, using browser geolocation or Open-Meteo city search, with a Karachi default, saved location, major-city fallbacks, countdowns, and optional browser notifications.
- Qibla bearing and great-circle distance calculations from the selected location, with a static direction display and optional permission-based device compass support.
- Azhar Raja kalam highlights, a Hijri calendar with upcoming dates, and rotating hadith and sunnah reminders.
- Static, search-friendly guides to prayer-time calculations, Qibla direction, naats, and the Qur'anic history of the Qibla.
- Responsive layout, persisted light/dark theme, and Cloudflare Pages security headers.

Prayer-time and city-search features require an internet connection to the Aladhan and Open-Meteo APIs. Geolocation and device-compass permissions require a secure context (HTTPS or localhost). Browser notifications require notification permission.
