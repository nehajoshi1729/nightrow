import { NextResponse } from "next/server";
import { listAdd, listRemove } from "@/lib/catalog";

export async function POST(request: Request) {
  const { id } = (await request.json()) as { id?: string };
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  listAdd(id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { id } = (await request.json()) as { id?: string };
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  listRemove(id);
  return NextResponse.json({ ok: true });
}
