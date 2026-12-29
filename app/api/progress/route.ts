import { NextResponse } from "next/server";
import { saveProgress } from "@/lib/catalog";

export async function POST(request: Request) {
  const body = (await request.json()) as { id?: string; seconds?: number; duration?: number };
  if (!body.id || body.seconds == null) {
    return NextResponse.json({ error: "id and seconds required" }, { status: 400 });
  }
  saveProgress(body.id, body.seconds, body.duration ?? 0);
  return NextResponse.json({ ok: true });
}
