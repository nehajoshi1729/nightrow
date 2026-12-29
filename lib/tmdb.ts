import { vibeFromGenres } from "./moods";
import type { CatalogTitle } from "./types";

const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

export function hasTmdbKey(): boolean {
  return Boolean(process.env.TMDB_API_KEY);
}

function key(): string {
  const k = process.env.TMDB_API_KEY;
  if (!k) throw new Error("Missing TMDB_API_KEY");
  return k;
}

export function posterUrl(path: string | null | undefined, size = "w342"): string | null {
  if (!path) return null;
  return `${IMG}/${size}${path}`;
}

export function backdropUrl(path: string | null | undefined): string | null {
  return posterUrl(path, "w1280");
}

type TmdbMovie = {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  popularity?: number;
};

function yearOf(date?: string): number | null {
  if (!date || date.length < 4) return null;
  const y = Number(date.slice(0, 4));
  return Number.isFinite(y) ? y : null;
}

export function fromTmdb(movie: TmdbMovie): CatalogTitle {
  const genreIds = movie.genre_ids ?? movie.genres?.map((g) => g.id) ?? [];
  const year = yearOf(movie.release_date);
  return {
    id: `tmdb:${movie.id}`,
    source: "tmdb",
    tmdbId: movie.id,
    title: movie.title || movie.name || "Untitled",
    overview: movie.overview ?? "",
    year,
    posterUrl: posterUrl(movie.poster_path),
    backdropUrl: backdropUrl(movie.backdrop_path),
    genreIds,
    vibe: vibeFromGenres(genreIds, year),
    popularity: movie.popularity ?? 0,
    youtubeKey: null,
    videoUrl: null,
  };
}

async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("api_key", key());
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDB ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

export async function tmdbTrending(): Promise<CatalogTitle[]> {
  if (!hasTmdbKey()) return [];
  const data = await tmdbGet<{ results: TmdbMovie[] }>("/trending/movie/week");
  return (data.results ?? []).map(fromTmdb);
}

export async function tmdbPopular(): Promise<CatalogTitle[]> {
  if (!hasTmdbKey()) return [];
  const data = await tmdbGet<{ results: TmdbMovie[] }>("/movie/popular");
  return (data.results ?? []).map(fromTmdb);
}

export async function tmdbDiscover(params: Record<string, string>): Promise<CatalogTitle[]> {
  if (!hasTmdbKey()) return [];
  const data = await tmdbGet<{ results: TmdbMovie[] }>("/discover/movie", {
    sort_by: "popularity.desc",
    ...params,
  });
  return (data.results ?? []).map(fromTmdb);
}

export async function tmdbSearchMovies(query: string): Promise<CatalogTitle[]> {
  if (!hasTmdbKey() || !query.trim()) return [];
  const data = await tmdbGet<{ results: TmdbMovie[] }>("/search/movie", {
    query: query.trim(),
    include_adult: "false",
  });
  return (data.results ?? []).map(fromTmdb);
}

export async function tmdbMovie(id: number): Promise<CatalogTitle | null> {
  if (!hasTmdbKey()) return null;
  const movie = await tmdbGet<TmdbMovie>(`/movie/${id}`);
  return fromTmdb(movie);
}

export async function tmdbTrailerKey(id: number): Promise<string | null> {
  if (!hasTmdbKey()) return null;
  const data = await tmdbGet<{ results: { type: string; site: string; key: string }[] }>(
    `/movie/${id}/videos`,
  );
  const yt = (data.results ?? []).find(
    (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"),
  );
  return yt?.key ?? data.results?.[0]?.key ?? null;
}

export const HOME_GENRE_ROWS: { name: string; id: number }[] = [
  { name: "Comedy", id: 35 },
  { name: "Science fiction", id: 878 },
  { name: "Thriller", id: 53 },
  { name: "Animation", id: 16 },
];
