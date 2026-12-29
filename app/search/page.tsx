import { Suspense } from "react";
import { io } from "next/cache";
import { Header } from "@/components/Header";
import { PageFallback } from "@/components/PageFallback";
import { Row } from "@/components/Row";
import { searchStore } from "@/lib/retrieve";

async function Results({ q }: { q: string }) {
  await io();
  const { intent, hits } = await searchStore(q);
  const titleHits = hits.filter((h) => h.reason === "title");
  const moodHits = hits.filter((h) => h.reason !== "title");
  return (
    <div className="pb-12">
      <p className="px-6 pt-6 text-sm text-zinc-400">
        {intent.moods.length ? `Mood: ${intent.moods.join(", ")}` : "Search"}
        {intent.yearFrom ? ` · ${intent.yearFrom}${intent.yearTo && intent.yearTo !== intent.yearFrom ? `–${intent.yearTo}` : ""}` : ""}
      </p>
      {!hits.length ? (
        <p className="px-6 pt-8 text-zinc-300">Nothing in the store matched that. Try a title or a mood like “cozy funny 90s”.</p>
      ) : null}
      <Row heading="Because you asked for this" titles={hits} />
      {titleHits.length && moodHits.length ? <Row heading="Closer in vibe" titles={moodHits} /> : null}
    </div>
  );
}

async function SearchInner({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  return (
    <>
      <Header query={q} />
      {q ? <Results q={q} /> : <p className="px-6 py-12 text-zinc-400">Type a title or say what you feel like watching.</p>}
    </>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageFallback label="Searching the store…" />}>
      <SearchInner searchParams={searchParams} />
    </Suspense>
  );
}
