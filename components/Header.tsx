import Link from "next/link";
import { SearchBar } from "./MicSearch";

export function Header({ query = "" }: { query?: string }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-white/10 bg-[#0b0c10]/90 px-6 py-3 backdrop-blur">
      <Link href="/" className="font-serif text-xl tracking-wide text-amber-200">
        Nightrow
      </Link>
      <SearchBar initial={query} />
      <Link href="/list" className="shrink-0 text-sm text-zinc-300 hover:text-amber-200">
        My List
      </Link>
    </header>
  );
}
