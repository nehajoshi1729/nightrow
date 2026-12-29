import { getDb } from "./db";
import { OPEN_FILMS, openFilm } from "./shorts";
import type { CatalogTitle } from "./types";

type TitleRow = {
  id: string;
  source: "tmdb" | "cc";
  tmdb_id: number | null;
  title: string;
  overview: string | null;
  year: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  genre_ids: string;
  vibe: string;
  popularity: number;
  youtube_key: string | null;
  video_url: string | null;
};

function fromRow(row: TitleRow): CatalogTitle {
  return {
    id: row.id,
    source: row.source,
    tmdbId: row.tmdb_id,
    title: row.title,
    overview: row.overview ?? "",
    year: row.year,
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    genreIds: JSON.parse(row.genre_ids) as number[],
    vibe: row.vibe,
    popularity: row.popularity,
    youtubeKey: row.youtube_key,
    videoUrl: row.video_url,
  };
}

export function upsertTitles(titles: CatalogTitle[]) {
  const db = getDb();
  const insert = db.prepare(`
    INSERT INTO titles (
      id, source, tmdb_id, title, overview, year, poster_url, backdrop_url,
      genre_ids, vibe, popularity, youtube_key, video_url
    ) VALUES (
      @id, @source, @tmdbId, @title, @overview, @year, @posterUrl, @backdropUrl,
      @genreIds, @vibe, @popularity, @youtubeKey, @videoUrl
    )
    ON CONFLICT(id) DO UPDATE SET
      title=excluded.title,
      overview=excluded.overview,
      year=excluded.year,
      poster_url=excluded.poster_url,
      backdrop_url=excluded.backdrop_url,
      genre_ids=excluded.genre_ids,
      vibe=excluded.vibe,
      popularity=excluded.popularity,
      youtube_key=COALESCE(excluded.youtube_key, titles.youtube_key),
      video_url=COALESCE(excluded.video_url, titles.video_url)
  `);
  const ftsDel = db.prepare("DELETE FROM titles_fts WHERE id = ?");
  const ftsIns = db.prepare("INSERT INTO titles_fts (id, title, vibe) VALUES (?, ?, ?)");
  const tx = db.transaction((rows: CatalogTitle[]) => {
    for (const t of rows) {
      insert.run({
        id: t.id,
        source: t.source,
        tmdbId: t.tmdbId,
        title: t.title,
        overview: t.overview,
        year: t.year,
        posterUrl: t.posterUrl,
        backdropUrl: t.backdropUrl,
        genreIds: JSON.stringify(t.genreIds),
        vibe: t.vibe,
        popularity: t.popularity,
        youtubeKey: t.youtubeKey,
        videoUrl: t.videoUrl,
      });
      ftsDel.run(t.id);
      ftsIns.run(t.id, t.title, t.vibe);
    }
  });
  tx(titles);
}

export function seedOpenFilms() {
  upsertTitles(OPEN_FILMS);
}

export function getTitle(id: string): CatalogTitle | undefined {
  seedOpenFilms();
  const cc = openFilm(id);
  if (cc) return cc;
  const row = getDb().prepare("SELECT * FROM titles WHERE id = ?").get(id) as TitleRow | undefined;
  return row ? fromRow(row) : undefined;
}

export function ftsSearch(query: string, limit = 20): CatalogTitle[] {
  seedOpenFilms();
  const q = query.trim();
  if (!q) return [];
  const parts = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean)
    .map((w) => w + "*");
  if (!parts.length) return [];
  const match = parts.join(" OR ");
  const rows = getDb()
    .prepare(
      `SELECT titles.* FROM titles_fts
       JOIN titles ON titles.id = titles_fts.id
       WHERE titles_fts MATCH ?
       ORDER BY rank
       LIMIT ?`,
    )
    .all(match, limit) as TitleRow[];
  return rows.map(fromRow);
}

export function allCached(): CatalogTitle[] {
  seedOpenFilms();
  const rows = getDb().prepare("SELECT * FROM titles").all() as TitleRow[];
  return rows.map(fromRow);
}

export function listAdd(id: string) {
  getDb()
    .prepare("INSERT OR REPLACE INTO my_list (title_id, added_at) VALUES (?, ?)")
    .run(id, Date.now());
}

export function listRemove(id: string) {
  getDb().prepare("DELETE FROM my_list WHERE title_id = ?").run(id);
}

export function listIds(): string[] {
  return (
    getDb().prepare("SELECT title_id FROM my_list ORDER BY added_at DESC").all() as {
      title_id: string;
    }[]
  ).map((r) => r.title_id);
}

export function listTitles(): CatalogTitle[] {
  return listIds().map(getTitle).filter((t): t is CatalogTitle => Boolean(t));
}

export function inList(id: string): boolean {
  const row = getDb().prepare("SELECT 1 FROM my_list WHERE title_id = ?").get(id);
  return Boolean(row);
}

export function saveProgress(id: string, seconds: number, duration: number) {
  getDb()
    .prepare(
      `INSERT INTO progress (title_id, seconds, duration, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(title_id) DO UPDATE SET
         seconds=excluded.seconds, duration=excluded.duration, updated_at=excluded.updated_at`,
    )
    .run(id, seconds, duration, Date.now());
}

export function getProgress(id: string): { seconds: number; duration: number } | undefined {
  return getDb()
    .prepare("SELECT seconds, duration FROM progress WHERE title_id = ?")
    .get(id) as { seconds: number; duration: number } | undefined;
}

export function continueWatching(): CatalogTitle | undefined {
  const row = getDb()
    .prepare("SELECT title_id FROM progress ORDER BY updated_at DESC LIMIT 1")
    .get() as { title_id: string } | undefined;
  return row ? getTitle(row.title_id) : undefined;
}
