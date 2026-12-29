import { NextResponse } from "next/server";
import { searchStore } from "@/lib/retrieve";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const result = await searchStore(q);
  return NextResponse.json(result);
}
