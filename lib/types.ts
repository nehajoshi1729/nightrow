export type CatalogTitle = {
  id: string;
  source: "tmdb" | "cc";
  tmdbId: number | null;
  title: string;
  overview: string;
  year: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  genreIds: number[];
  vibe: string;
  popularity: number;
  youtubeKey: string | null;
  videoUrl: string | null;
};

export type Intent = {
  text: string;
  genres: number[];
  moods: string[];
  yearFrom?: number;
  yearTo?: number;
  people: string[];
};

export type SearchHit = CatalogTitle & {
  reason: "title" | "keyword" | "mood" | "discover";
  score: number;
};
