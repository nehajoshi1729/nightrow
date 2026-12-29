import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/** Optional local Chroma over owned vibe strings. No-op if the index is missing. */
export function chromaQuery(q: string): Promise<string[]> {
  const dir = path.join(process.cwd(), "data", "chroma");
  const script = path.join(process.cwd(), "retrieve", "query.py");
  if (!q.trim() || !existsSync(dir) || !existsSync(script)) return Promise.resolve([]);

  return new Promise((resolve) => {
    const child = spawn("python3", [script, q], { cwd: process.cwd() });
    let out = "";
    const timer = setTimeout(() => {
      child.kill();
      resolve([]);
    }, 5000);
    child.stdout.on("data", (buf: Buffer) => {
      out += buf.toString();
    });
    child.on("error", () => {
      clearTimeout(timer);
      resolve([]);
    });
    child.on("close", () => {
      clearTimeout(timer);
      try {
        const ids = JSON.parse(out.trim()) as unknown;
        resolve(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
      } catch {
        resolve([]);
      }
    });
  });
}
