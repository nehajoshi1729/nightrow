import Image from "next/image";
import Link from "next/link";
import type { CatalogTitle } from "@/lib/types";

export function TitleCard({ title }: { title: CatalogTitle }) {
  return (
    <Link
      href={`/title/${encodeURIComponent(title.id)}`}
      className="group w-[142px] shrink-0 snap-start sm:w-[170px]"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-white/5">
        {title.posterUrl ? (
          <Image
            src={title.posterUrl}
            alt={title.title}
            fill
            sizes="170px"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-2 text-center text-xs text-zinc-400">
            {title.title}
          </div>
        )}
      </div>
      <p className="mt-2 truncate text-sm text-zinc-200 group-hover:text-amber-200">
        {title.title}
      </p>
      {title.year ? <p className="text-xs text-zinc-500">{title.year}</p> : null}
    </Link>
  );
}
