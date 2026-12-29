import Link from "next/link";
import type { CatalogTitle } from "@/lib/types";

export function Hero({ title }: { title: CatalogTitle }) {
  const bg = title.backdropUrl || title.posterUrl;
  return (
    <section className="relative min-h-[52vh] w-full overflow-hidden bg-black">
      {bg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-[#0b0c10]/50 to-transparent" />
      <div className="relative flex min-h-[52vh] max-w-3xl flex-col justify-end px-6 py-12">
        <p className="text-xs uppercase tracking-[0.25em] text-amber-200/80">Tonight</p>
        <h1 className="mt-2 font-serif text-4xl text-zinc-50 sm:text-5xl">{title.title}</h1>
        <p className="mt-3 line-clamp-3 text-zinc-300">{title.overview || title.vibe}</p>
        <div className="mt-6 flex gap-3">
          <Link
            href={`/watch/${encodeURIComponent(title.id)}`}
            className="rounded bg-amber-200 px-5 py-2 text-sm font-medium text-black hover:bg-amber-100"
          >
            Play
          </Link>
          <Link
            href={`/title/${encodeURIComponent(title.id)}`}
            className="rounded border border-white/20 px-5 py-2 text-sm text-zinc-100 hover:bg-white/10"
          >
            Details
          </Link>
        </div>
      </div>
    </section>
  );
}
