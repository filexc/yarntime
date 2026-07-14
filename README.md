# YarnTime

Crochet and knitting project tracker — sessions with a stopwatch, pattern links and PDFs, and multi-device sync when you want it.

**Works immediately** with browser `localStorage`. No account required.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

## Install on your phone (PWA)

YarnTime is installable as an app once deployed over HTTPS (e.g. Vercel):

1. Open the live URL on your phone
2. **iPhone (Safari):** Share → **Add to Home Screen**
3. **Android (Chrome):** Menu → **Install app** / **Add to Home screen**

Your data stays in that device’s browser storage. Use **Sync → Export / Import** to move projects between laptop and phone.

## Deploy to Vercel

```bash
npx vercel
```

Follow the prompts, then for production:

```bash
npx vercel --prod
```

Or connect the GitHub repo in the [Vercel dashboard](https://vercel.com/new).

## Features

- **Projects** — name, craft (crochet/knitting), status (active/paused/finished), notes
- **Session stopwatch** — start / pause / resume / stop; persists across refresh; logs duration and optional notes
- **Patterns** — attach a URL and/or upload a PDF (stored as base64 locally, with a size warning)
- **Export / import** — move data between devices via JSON backup (Sync page)
- **Optional Supabase** — schema + client helpers for cloud sync when env vars are set

## Local mode (default)

Project metadata lives in browser `localStorage`. Pattern PDFs are stored separately in **IndexedDB** (up to ~40MB each) so large patterns don’t blow the storage quota.

To use another phone or computer without cloud setup:

1. Open **Sync** in the app
2. **Download backup** (or copy JSON) — PDFs are included in the backup
3. On the other device, **Import backup**

## Multi-device with Supabase (optional)

1. Create a free project at [supabase.com](https://supabase.com)
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql)
3. Create a Storage bucket named `patterns` (for PDF uploads later)
4. Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

5. Restart `npm run dev`

The Sync page detects when Supabase is configured. Client helpers live in `src/lib/cloudSync.ts` (`pushAppDataToSupabase` / `pullAppDataFromSupabase`) for signed-in users. Until you wire auth UI, export/import remains the simplest multi-device path.

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4
- `@supabase/supabase-js` (optional)

## Brand & design

Soft sage / moss greens, wool ivory gradients, Fraunces + DM Sans — fiber-craft calm, not purple-AI chrome.
