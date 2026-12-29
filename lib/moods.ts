/** Mood vocabulary we own. Genre ids are TMDB ids used only as discover filters. */
export const MOODS: Record<string, { aliases: string[]; genreIds: number[] }> = {
  cozy: { aliases: ["cozy", "cosy", "warm", "comfort", "rainy", "night in", "night-in"], genreIds: [10749, 35, 10751] },
  funny: { aliases: ["funny", "comedy", "hilarious", "laugh"], genreIds: [35] },
  tense: { aliases: ["tense", "thriller", "suspense", "edge"], genreIds: [53, 80] },
  scary: { aliases: ["scary", "horror", "spooky"], genreIds: [27] },
  epic: { aliases: ["epic", "grand", "adventure"], genreIds: [12, 28, 14] },
  thoughtful: { aliases: ["thoughtful", "slow", "quiet", "low plot", "low-plot", "no plot"], genreIds: [18] },
  romantic: { aliases: ["romantic", "romance", "love"], genreIds: [10749] },
  weird: { aliases: ["weird", "strange", "offbeat"], genreIds: [14, 878] },
};

export const GENRE_NAMES: Record<number, string> = {
  28: "action",
  12: "adventure",
  16: "animation",
  35: "comedy",
  80: "crime",
  99: "documentary",
  18: "drama",
  10751: "family",
  14: "fantasy",
  36: "history",
  27: "horror",
  10402: "music",
  9648: "mystery",
  10749: "romance",
  878: "science fiction",
  10770: "tv movie",
  53: "thriller",
  10752: "war",
  37: "western",
};

const NAME_TO_ID = Object.fromEntries(
  Object.entries(GENRE_NAMES).map(([id, name]) => [name, Number(id)]),
);

export function genreIdForName(word: string): number | undefined {
  return NAME_TO_ID[word.toLowerCase()];
}

export function vibeFromGenres(genreIds: number[], year: number | null): string {
  const moods: string[] = [];
  for (const [mood, spec] of Object.entries(MOODS)) {
    if (spec.genreIds.some((id) => genreIds.includes(id))) moods.push(mood);
  }
  const genreWords = genreIds.map((id) => GENRE_NAMES[id]).filter(Boolean);
  const decade = year ? `${Math.floor(year / 10) * 10}s` : "";
  const nightIn = moods.includes("cozy") || moods.includes("funny")
    ? "a warm low-stakes night-in."
    : moods.includes("tense")
      ? "a tight, uneasy watch."
      : "a catalog night."
  return [moods.join(" "), genreWords.join(" "), decade, nightIn].filter(Boolean).join(". ");
}
