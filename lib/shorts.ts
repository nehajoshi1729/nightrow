import type { CatalogTitle } from "./types";

/** Creative Commons / open films we may play as HTML5 MP4 (HTTP, Range). */
export const OPEN_FILMS: CatalogTitle[] = [
  {
    id: "cc:bunny",
    source: "cc",
    tmdbId: null,
    title: "Big Buck Bunny",
    overview: "A cranky rabbit's day goes sideways. Blender Foundation, Creative Commons.",
    year: 2008,
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/440px-Big_buck_bunny_poster_big.jpg",
    backdropUrl: null,
    genreIds: [16, 35],
    vibe: "funny cozy playful. animation comedy. 2000s. a warm low-stakes night-in.",
    popularity: 10,
    youtubeKey: null,
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  },
  {
    id: "cc:sintel",
    source: "cc",
    tmdbId: null,
    title: "Sintel",
    overview: "A girl searches for her dragon. Blender Foundation, Creative Commons.",
    year: 2010,
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Sintel_poster.jpg/440px-Sintel_poster.jpg",
    backdropUrl: null,
    genreIds: [16, 12, 14],
    vibe: "epic thoughtful. animation adventure fantasy. 2010s. a catalog night.",
    popularity: 9,
    youtubeKey: null,
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
  },
  {
    id: "cc:tears",
    source: "cc",
    tmdbId: null,
    title: "Tears of Steel",
    overview: "Live-action and robots in Amsterdam. Blender Foundation, Creative Commons.",
    year: 2012,
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Tears_of_Steel_poster.jpg/440px-Tears_of_Steel_poster.jpg",
    backdropUrl: null,
    genreIds: [878, 28],
    vibe: "epic tense. science fiction action. 2010s. a tight, uneasy watch.",
    popularity: 8,
    youtubeKey: null,
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
  },
  {
    id: "cc:elephants",
    source: "cc",
    tmdbId: null,
    title: "Elephants Dream",
    overview: "Two people in a machine world. Blender Foundation, Creative Commons.",
    year: 2006,
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Elephants_Dream_s5_both.jpg/440px-Elephants_Dream_s5_both.jpg",
    backdropUrl: null,
    genreIds: [16, 878],
    vibe: "weird thoughtful. animation science fiction. 2000s. a catalog night.",
    popularity: 7,
    youtubeKey: null,
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  },
];

export function openFilm(id: string): CatalogTitle | undefined {
  return OPEN_FILMS.find((f) => f.id === id);
}
