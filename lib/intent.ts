import { GENRE_NAMES, MOODS, genreIdForName } from "./moods";
import type { Intent } from "./types";

const DECADES: { re: RegExp; from: number; to: number }[] = [
  { re: /\b90s\b|\b1990s\b|\b199\ds\b/i, from: 1990, to: 1999 },
  { re: /\b80s\b|\b1980s\b/i, from: 1980, to: 1989 },
  { re: /\b70s\b|\b1970s\b/i, from: 1970, to: 1979 },
  { re: /\b2000s\b|\baughts\b/i, from: 2000, to: 2009 },
  { re: /\b2010s\b/i, from: 2010, to: 2019 },
  { re: /\b2020s\b/i, from: 2020, to: 2029 },
];

function localParse(text: string): Intent {
  const lower = text.toLowerCase();
  const moods: string[] = [];
  const genres = new Set<number>();

  for (const [mood, spec] of Object.entries(MOODS)) {
    if (spec.aliases.some((a) => lower.includes(a))) {
      moods.push(mood);
      for (const id of spec.genreIds) genres.add(id);
    }
  }

  for (const [id, name] of Object.entries(GENRE_NAMES)) {
    if (new RegExp(`\\b${name}\\b`, "i").test(lower)) genres.add(Number(id));
  }
  const named = lower.match(/\b(sci-?fi|science fiction)\b/);
  if (named) genres.add(878);

  const extra = lower.match(/\b[a-z][a-z]+\b/g) ?? [];
  for (const w of extra) {
    const id = genreIdForName(w);
    if (id) genres.add(id);
  }

  let yearFrom: number | undefined;
  let yearTo: number | undefined;
  const year = lower.match(/\b(19|20)\d{2}\b/);
  if (year) {
    yearFrom = Number(year[0]);
    yearTo = yearFrom;
  }
  for (const d of DECADES) {
    if (d.re.test(lower)) {
      yearFrom = d.from;
      yearTo = d.to;
    }
  }

  return {
    text: text.trim(),
    genres: [...genres],
    moods,
    yearFrom,
    yearTo,
    people: [],
  };
}

type XaiIntent = {
  genres?: string[];
  moods?: string[];
  yearFrom?: number;
  yearTo?: number;
  people?: string[];
};

export async function parseIntent(text: string): Promise<Intent> {
  const base = localParse(text);
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey || !text.trim()) return base;

  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "grok-4-1-fast-non-reasoning",
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              'Extract movie search filters from the user. Reply JSON only: {"genres":["comedy"],"moods":["cozy"],"yearFrom":1990,"yearTo":1999,"people":[]}. Genres lowercase. Moods from: cozy,funny,tense,scary,epic,thoughtful,romantic,weird. No plot summaries.',
          },
          { role: "user", content: text.slice(0, 400) },
        ],
      }),
    });
    if (!res.ok) return base;
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = body.choices?.[0]?.message?.content ?? "";
    const json = JSON.parse(raw.replace(/```json|```/g, "").trim()) as XaiIntent;
    const genres = new Set(base.genres);
    for (const name of json.genres ?? []) {
      const id = genreIdForName(name.replace(/-/g, " "));
      if (id) genres.add(id);
      if (name.includes("sci")) genres.add(878);
    }
    const moods = [...new Set([...base.moods, ...(json.moods ?? [])])];
    return {
      text: base.text,
      genres: [...genres],
      moods,
      yearFrom: json.yearFrom ?? base.yearFrom,
      yearTo: json.yearTo ?? base.yearTo,
      people: json.people ?? [],
    };
  } catch {
    return base;
  }
}

export { localParse };
