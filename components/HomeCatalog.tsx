import { io } from "next/cache";
import { continueWatching, seedOpenFilms, upsertTitles } from "@/lib/catalog";
import { OPEN_FILMS } from "@/lib/shorts";
import { HOME_GENRE_ROWS, hasTmdbKey, tmdbDiscover, tmdbPopular, tmdbTrending } from "@/lib/tmdb";
import { Hero } from "./Hero";
import { Row } from "./Row";

export async function HomeCatalog() {
  await io();
  seedOpenFilms();
  const [trending, popular, ...genreRows] = await Promise.all([
    tmdbTrending(),
    tmdbPopular(),
    ...HOME_GENRE_ROWS.map((g) => tmdbDiscover({ with_genres: String(g.id) })),
  ]);
  upsertTitles([...trending, ...popular, ...genreRows.flat()]);
  const resume = continueWatching();
  const hero = resume ?? trending[0] ?? OPEN_FILMS[0];

  return (
    <>
      {hero ? <Hero title={hero} /> : null}
      {!hasTmdbKey() ? (
        <p className="px-6 pt-6 text-sm text-amber-200/90">
          Add TMDB_API_KEY to .env.local to load the catalog. Open films below still play.
        </p>
      ) : null}
      <Row heading="Open films" titles={OPEN_FILMS} />
      <Row heading="Trending this week" titles={trending} />
      <Row heading="Popular" titles={popular} />
      {HOME_GENRE_ROWS.map((g, i) => (
        <Row key={g.id} heading={g.name} titles={genreRows[i] ?? []} />
      ))}
    </>
  );
}
