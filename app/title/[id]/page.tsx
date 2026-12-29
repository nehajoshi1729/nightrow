import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Header } from "@/components/Header";
import { ListButton } from "@/components/ListButton";
import { PageFallback } from "@/components/PageFallback";
import { getTitle, inList, seedOpenFilms, upsertTitles } from "@/lib/catalog";
import { OPEN_FILMS } from "@/lib/shorts";
import { hasTmdbKey, tmdbMovie, tmdbTrailerKey } from "@/lib/tmdb";

export function generateStaticParams() {
  return OPEN_FILMS.map((f) => ({ id: f.id }));
}

async function TitleBody({ params }: { params: Promise<{ id: string }> }) {
  await io();
  seedOpenFilms();
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  let title = getTitle(id);
  if (!title && id.startsWith("tmdb:") && hasTmdbKey()) {
    const tmdbId = Number(id.slice(5));
    const fetched = await tmdbMovie(tmdbId);
    if (fetched) {
      fetched.youtubeKey = await tmdbTrailerKey(tmdbId);
      upsertTitles([fetched]);
      title = fetched;
    }
  }
  if (!title) notFound();
  const saved = inList(title.id);
  const canPlay = Boolean(title.videoUrl || title.youtubeKey || title.source === "tmdb");

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="text-xs uppercase tracking-[0.2em] text-amber-200/80">
        {title.source === "cc" ? "Open film" : "Title"}
      </p>
      <h1 className="mt-2 font-serif text-4xl">{title.title}</h1>
      <p className="mt-2 text-zinc-400">
        {[title.year, title.source === "cc" ? "Creative Commons" : "TMDB catalog"].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-6 text-zinc-200">{title.overview || title.vibe}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {canPlay ? (
          <Link
            href={`/watch/${encodeURIComponent(title.id)}`}
            className="rounded bg-amber-200 px-5 py-2 text-sm font-medium text-black hover:bg-amber-100"
          >
            Play
          </Link>
        ) : null}
        <ListButton id={title.id} saved={saved} />
      </div>
    </main>
  );
}

export default function TitlePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Header />
      <Suspense fallback={<PageFallback label="Loading title…" />}>
        <TitleBody params={params} />
      </Suspense>
    </>
  );
}
