/**
 * PROTOTYPE · the order venues are listed in on one night: A to Z, ignoring a leading "The".
 *
 * Most listings state no start time (Ari, December 11, 2026), so a night cannot be ordered by
 * time; the order comes from the venue. It is plain A to Z because that is the one order a
 * reader recognizes without being told, and it is what crawlspace's daily list does, which
 * is the list local show-goers already read.
 *
 * TRIED AND DROPPED: starting the alphabet at a different letter each night, so that the same
 * venues were not first every night. Ari's verdict (December 15, 2026) was that it made the
 * list hard to read, because nobody could tell how it was organized. Being first by name is
 * the smaller cost. If it needs answering later, the answer should be visible, such as a
 * "picks" section above the list, and not a hidden rule in the sort.
 *
 * A leading "The" is ignored, as crawlspace does and as any index does: otherwise The Terminal
 * Bar, The Midway Saloon and a third of a city's venues sit together under T.
 */
const sortKey = (name: string) => name.replace(/^the\s+/i, "").toUpperCase();

/** `items` A to Z by name. */
export function byVenueName<T>(items: T[], name: (item: T) => string): T[] {
  return [...items].sort((a, b) => sortKey(name(a)).localeCompare(sortKey(name(b)), "en-US"));
}
