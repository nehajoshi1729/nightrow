"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ListButton({ id, saved }: { id: string; saved: boolean }) {
  const [on, setOn] = useState(saved);
  const router = useRouter();

  async function toggle() {
    const next = !on;
    setOn(next);
    await fetch("/api/list", {
      method: next ? "POST" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      className="rounded border border-white/20 px-5 py-2 text-sm text-zinc-100 hover:bg-white/10"
    >
      {on ? "Remove from My List" : "Add to My List"}
    </button>
  );
}
