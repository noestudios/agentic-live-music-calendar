/**
 * PROTOTYPE · the order venues are listed in on one night.
 *
 * Most listings state no start time (Ari, December 11, 2026), so a night cannot be ordered by
 * time: it would be a short timed list above a long "time not listed" pile. The order has to
 * come from the venue. Plain A to Z has a cost Ari named: the same venues are first every
 * night, for no better reason than their name, and on a phone "first" is most of what gets seen.
 *
 * So the list stays alphabetical, which keeps it scannable for someone looking for one venue,
 * but it STARTS at a different letter each night and wraps around: M to Z, then A to L. The
 * letter moves seven places a day, which visits all 26 before repeating, so over a month every
 * venue gets its turn near the top and no venue can buy or name its way there. A random shuffle
 * would be as fair but cannot be scanned, and would move rows between visits on the same day.
 *
 * A leading "The" is ignored, as in any index: otherwise a third of a city's venues sit under T.
 */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const sortKey = (name: string) => name.replace(/^the\s+/i, "").toUpperCase();

/** The letter a night's list starts at. `date` is YYYY-MM-DD. */
export function startLetter(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  // Whole days since 1970, from the date's own numbers: no timezone is involved.
  const day = Math.round(Date.UTC(y!, m! - 1, d!) / 86_400_000);
  return LETTERS[(((day * 7) % 26) + 26) % 26]!;
}

/** `items` A to Z by name, rotated to begin at the night's start letter. */
export function fairOrder<T>(date: string, items: T[], name: (item: T) => string): T[] {
  const sorted = [...items].sort((a, b) => sortKey(name(a)).localeCompare(sortKey(name(b)), "en-US"));
  const letter = startLetter(date);
  const first = sorted.findIndex((item) => sortKey(name(item)).charAt(0) >= letter);
  return first <= 0 ? sorted : [...sorted.slice(first), ...sorted.slice(0, first)];
}
