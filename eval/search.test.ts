import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { searchStore } from "../lib/retrieve";

const cases = JSON.parse(readFileSync(new URL("./search.json", import.meta.url), "utf8")) as {
  q: string;
  must?: string[];
  kind?: string;
}[];

describe("hybrid search", () => {
  for (const c of cases) {
    it(c.q, async () => {
      const { hits } = await searchStore(c.q);
      if (c.must) {
        const ids = new Set(hits.map((h) => h.id));
        for (const id of c.must) assert.ok(ids.has(id), `missing ${id} in ${[...ids].join(",")}`);
      }
      if (c.kind === "mood") {
        assert.ok(hits.length > 0, "expected vibe matches");
      }
    });
  }
});
