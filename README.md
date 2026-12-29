# Nightrow

Original streaming site: browse rows, title pages, licensed playback, and search (typed or spoken). Not affiliated with Netflix or TMDB.

## What it is

- Home rows from [TMDB](https://www.themoviedb.org/) (posters and metadata)
- Play: YouTube trailers, plus a Creative Commons **Open films** row (HTML5 MP4 over HTTP)
- Typed search (SQLite FTS + TMDB) and fuzzy mood search
- Mic: WebRTC `getUserMedia` + in-browser Whisper (audio stays on device; typing always works)
- My List and continue watching, stored locally in SQLite
- HTTP only for video. No WebSockets. WebRTC is the mic, not the player.

This product uses the TMDB API but is not endorsed, certified, or otherwise approved by TMDB.

## Setup

```bash
cp .env.example .env.local
# put your TMDB_API_KEY in .env.local
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in Chrome, Edge, Firefox, or Safari (not an in-app preview).

Click ● in the search bar, allow the microphone, speak a short phrase, then pause (or click ■). The first time, the tab downloads a small English voice model (~40 MB) from Hugging Face and caches it. After that, search should fill in and open `/search` without Enter.

Optional `XAI_API_KEY` improves spoken-query parsing. Without it, a local mood map still works.

## Scripts

- `npm run dev` — development server
- `npm run build` / `npm start` — production
- `npm test` — parser and search eval fixtures
- `npm run test:e2e` — Playwright clone + typed-search fallback (needs Chromium: `npx playwright install chromium`)

## Optional Chroma (fuzzy vibe)

Does **not** embed TMDB overviews. Indexes owned vibe strings from SQLite.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r retrieve/requirements.txt
python retrieve/ingest.py
```

Search still works without this (FTS + TMDB + token overlap).
