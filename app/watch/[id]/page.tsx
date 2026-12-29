import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Html5Player, YoutubePlayer } from "@/components/Player";
import { PageFallback } from "@/components/PageFallback";
import { getProgress, getTitle, seedOpenFilms, upsertTitles } from "@/lib/catalog";
import { OPEN_FILMS } from "@/lib/shorts";
import { hasTmdbKey, tmdbMovie, tmdbTrailerKey } from "@/lib/tmdb";

export function generateStaticParams() {
  return OPEN_FILMS.map((f) => ({ id: f.id }));
}

async function WatchBody({ params }: { params: Promise<{ id: string }> }) {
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
  const progress = getProgress(title.id);
  const youtube = title.youtubeKey;
  const mp4 = title.videoUrl;

  return (
    <div className="flex min-h-screen flex-col bg-black">
      <div className="flex items-center justify-between px-4 py-3 text-sm">
        <Link href={`/title/${encodeURIComponent(title.id)}`} className="text-zinc-200 hover:text-amber-200">
          ← {title.title}
        </Link>
        <span className="text-zinc-500">Esc to leave</span>
      </div>
      <div className="relative min-h-0 flex-1">
        {mp4 ? (
          <Html5Player src={mp4} titleId={title.id} startAt={progress?.seconds ?? 0} />
        ) : youtube ? (
          <YoutubePlayer youtubeKey={youtube} />
        ) : (
          <p className="p-8 text-zinc-400">No licensed video for this title. Try an Open film from the home row.</p>
        )}
      </div>
    </div>
  );
}

export default function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback label="Loading player…" />}>
      <WatchBody params={params} />
    </Suspense>
  );
}
