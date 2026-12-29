import { Suspense } from "react";
import { io } from "next/cache";
import { Header } from "@/components/Header";
import { PageFallback } from "@/components/PageFallback";
import { Row } from "@/components/Row";
import { listTitles, seedOpenFilms } from "@/lib/catalog";

async function SavedRow() {
  await io();
  seedOpenFilms();
  const titles = listTitles();
  if (!titles.length) {
    return <p className="px-6 pt-8 text-zinc-400">Nothing saved yet.</p>;
  }
  return <Row heading="Saved" titles={titles} />;
}

export default function ListPage() {
  return (
    <>
      <Header />
      <h1 className="px-6 pt-8 font-serif text-3xl">My List</h1>
      <Suspense fallback={<PageFallback label="Loading your list…" />}>
        <SavedRow />
      </Suspense>
    </>
  );
}
