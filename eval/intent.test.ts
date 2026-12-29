import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { localParse } from "../lib/intent";

const cases = JSON.parse(
  readFileSync(new URL("./intent.json", import.meta.url), "utf8"),
) as {
  q: string;
  moods?: string[];
  genres?: number[];
  yearFrom?: number | null;
  yearTo?: number;
}[];

describe("intent parser", () => {
  for (const c of cases) {
    it(c.q, () => {
      const got = localParse(c.q);
      if (c.moods) {
        for (const m of c.moods) assert.ok(got.moods.includes(m), `missing mood ${m}`);
      }
      if (c.genres) {
        for (const g of c.genres) assert.ok(got.genres.includes(g), `missing genre ${g}`);
      }
      if (c.yearFrom) assert.equal(got.yearFrom, c.yearFrom);
      if (c.yearTo) assert.equal(got.yearTo, c.yearTo);
    });
  }
});
