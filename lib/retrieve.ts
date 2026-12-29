import { allCached, ftsSearch, upsertTitles } from "./catalog";
import { chromaQuery } from "./chroma";
import { parseIntent } from "./intent";
import { hasTmdbKey, tmdbDiscover, tmdbSearchMovies } from "./tmdb";
import type { CatalogTitle, Intent, SearchHit } from "./types";

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
}

function semanticScore(intent: Intent, title: CatalogTitle): number {
  const q = new Set([...tokens(intent.text), ...intent.moods]);
  const doc = new Set(tokens(`${title.vibe} ${title.title}`));
  if (q.size === 0 || doc.size === 0) return 0;
  let hit = 0;
  for (const t of q) if (doc.has(t)) hit += 1;
  const overlap = hit / q.size;
  const genre =
    intent.genres.length === 0
      ? 0
      : intent.genres.filter((g) => title.genreIds.includes(g)).length / intent.genres.length;
  const year =
    intent.yearFrom && title.year
      ? title.year >= intent.yearFrom && title.year <= (intent.yearTo ?? intent.yearFrom)
        ? 0.2
        : 0
      : 0;
  return overlap * 2 + genre + year;
}

function merge(parts: SearchHit[]): SearchHit[] {
  const best = new Map<string, SearchHit>();
  for (const hit of parts) {
    const prev = best.get(hit.id);
    if (!prev || hit.score > prev.score) best.set(hit.id, hit);
  }
  return [...best.values()].sort((a, b) => b.score - a.score);
}

function asHits(
  titles: CatalogTitle[],
  reason: SearchHit["reason"],
  score: (t: CatalogTitle) => number,
): SearchHit[] {
  return titles.map((t) => ({ ...t, reason, score: score(t) }));
}

export async function searchStore(query: string): Promise<{ intent: Intent; hits: SearchHit[] }> {
  const intent = await parseIntent(query);
  const lexical = asHits(ftsSearch(intent.text), "title", (t) => {
    const q = intent.text.toLowerCase();
    const title = t.title.toLowerCase();
    if (title === q) return 100;
    if (title.startsWith(q)) return 80;
    if (title.includes(q)) return 50;
    return 20;
  });

  let discover: SearchHit[] = [];
  let tmdbTitle: SearchHit[] = [];
  if (hasTmdbKey()) {
    tmdbTitle = asHits(await tmdbSearchMovies(intent.text), "title", (t) => 15 + t.popularity / 100);
    const params: Record<string, string> = {};
    if (intent.genres.length) params.with_genres = intent.genres.join("|");
    if (intent.yearFrom) params["primary_release_date.gte"] = `${intent.yearFrom}-01-01`;
    if (intent.yearTo) params["primary_release_date.lte"] = `${intent.yearTo}-12-31`;
    if (Object.keys(params).length) {
      discover = asHits(await tmdbDiscover(params), "discover", (t) => 10 + t.popularity / 200);
    }
    upsertTitles([...tmdbTitle, ...discover]);
  }

  const cached = allCached();
  const moodHits = asHits(cached, "mood", (t) => semanticScore(intent, t)).filter((h) => h.score > 0.35);

  const byId = new Map(cached.map((t) => [t.id, t]));
  const chromaIds = await chromaQuery([intent.text, ...intent.moods].join(" "));
  const chromaHits: SearchHit[] = [];
  chromaIds.forEach((id, i) => {
    const t = byId.get(id);
    if (t) chromaHits.push({ ...t, reason: "mood", score: 12 - i * 0.4 });
  });

  const hits = merge([...lexical, ...tmdbTitle, ...discover, ...moodHits, ...chromaHits]).slice(0, 24);
  return { intent, hits };
}
