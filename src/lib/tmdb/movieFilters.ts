const BLOCKED_TMDB_MOVIE_IDS = new Set<number>([
  322484, // Game of Thrones: The IMAX Experience
]);

/**
 * Returns true for TMDB movie entries that are actually TV specials,
 * compilation screenings, or behind-the-scenes bonus videos.
 */
export function isExcludedMovie(raw: {
  id?: unknown;
  video?: unknown;
}): boolean {
  if (raw.video === true) return true;

  const id = typeof raw.id === "number" ? raw.id : Number(raw.id);
  if (Number.isInteger(id) && BLOCKED_TMDB_MOVIE_IDS.has(id)) return true;

  return false;
}
