/**
 * PROTOTYPE · real posters for the layout study.
 *
 * Ari wants show posters in the calendar, small (December 11, 2026). The sample data has two
 * poster URLs and both point at example.com, so there was nothing real to look at. The
 * stand-ins here are pictures that four Twin Cities venues had on their own calendar pages
 * (poster-links.ts): portrait flyers, squares, wide banners and plain press photos, which is
 * the mix a real calendar has to crop.
 *
 * WHAT THIS IS NOT. The images are not copied into the repo: each is a link to the venue's own
 * file, loaded by the reader's browser through RemoteImage (no-referrer), exactly as a real
 * `image_url` would be. And a poster here does NOT belong to the listing it sits on: the
 * listings are sample or made-up shows, so the poster is a stand-in, handed out by a hash of the
 * show's id. The pop-up view says so. This must not outlive the prototype.
 *
 * Posters go by venue (posterShare), because that is how it is in life: some venues make a
 * poster for nearly every show, some for the odd one, and some never do. Round two gave 85% of
 * all listings a poster, which hid the case Ari raised on December 16, 2026: a venue with no
 * posters at all, next to one that always has them. About half of listings now have none.
 */
import type { ShowSummary } from "@/lib/types";
import { POSTER_LINKS } from "./poster-links";

// `thumb` is a small version of the same picture for the square on a listing. A 56px square
// does not need a 600 KB file, and a night of them adds up: the small versions average 28 KB.
export type SamplePoster = { url: string; thumb: string; from: string };

export const SAMPLE_POSTERS: SamplePoster[] = POSTER_LINKS.map(([from, url, thumb]) => ({ from, url, thumb }));

/** The sample data's two poster URLs point at example.com and never load: treat them as none. */
export function usableImage(url: string | null | undefined) {
  if (!url) return null;
  try {
    return new URL(url).hostname.endsWith("example.com") ? null : url;
  } catch {
    return null;
  }
}

// Share of a venue's listings that get a stand-in poster. Roughly four venues in ten nearly
// always have one, a quarter sometimes do, and the rest never do.
function posterShare(venueId: number) {
  const v = (Math.imul(venueId + 5, 2654435761) >>> 0) % 100;
  return v < 40 ? 90 : v < 65 ? 40 : 0;
}

/**
 * The poster to draw for a show in the study: its own, if the data has a usable one (then
 * `from` is null, because it is the real thing), otherwise a stand-in for some shows,
 * depending on the venue, otherwise nothing. The same show always gets the same answer.
 */
export function posterFor(show: Pick<ShowSummary, "id" | "image_url" | "venue">): { url: string; thumb: string; from: string | null } | null {
  const own = usableImage(show.image_url);
  if (own) return { url: own, thumb: own, from: null };
  // A different multiplier from kinds.ts's hash, so "has a poster" is independent of "is an open mic".
  const h = Math.imul(show.id + 17, 2246822519) >>> 0;
  if (h % 100 >= posterShare(show.venue.id)) return null;
  return SAMPLE_POSTERS[(h >>> 8) % SAMPLE_POSTERS.length]!;
}
