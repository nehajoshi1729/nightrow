import { TitleCard } from "./TitleCard";
import type { CatalogTitle } from "@/lib/types";

export function Row({ heading, titles }: { heading: string; titles: CatalogTitle[] }) {
  if (!titles.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 px-6 text-lg font-medium tracking-wide text-zinc-100">{heading}</h2>
      <div className="flex gap-3 overflow-x-auto px-6 pb-2 snap-x">
        {titles.map((t) => (
          <TitleCard key={t.id} title={t} />
        ))}
      </div>
    </section>
  );
}
