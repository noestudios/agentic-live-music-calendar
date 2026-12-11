/**
 * PROTOTYPE ONLY: the detail records behind the +30 study's made-up shows, venues and artists,
 * so their links open a real page instead of a 404.
 *
 * Nothing is stored. Every fake id already says where it came from (stress.ts):
 *   - a venue is 90000 + its index in VENUE_NAMES, an artist 95000 + its index in ARTISTS;
 *   - a show is dayNumber * 1000 + n, where dayNumber is its date's YYMMDD digits.
 * stress.ts seeds its generator per DATE, so regenerating that one date gives back exactly the
 * show the calendar drew. A venue's or artist's shows are the same generator run over a window.
 *
 * The routes ask for these only when +30 is on (readLayoutChoice), so with it off a fake id is
 * still a 404, as it should be: the real API has never heard of it.
 */
import { Temporal } from "@js-temporal/polyfill";
import type { ArtistDetail, MetroSummary, ShowDetail, ShowSummary, VenueDetail } from "@/lib/types";
import { FAKE_ARTIST_NAMES, FAKE_VENUE_NAMES, padWithFakeVenues } from "./stress";

const VENUE_BASE = 90000;
const ARTIST_BASE = 95000;

/** The date a fake show id encodes ("2026-10-09" for 26100903), or null if it encodes none. */
function dateOfShowId(id: number): string | null {
  const digits = String(Math.floor(id / 1000));
  if (digits.length !== 6) return null;
  try {
    return Temporal.PlainDate.from(
      { year: 2000 + Number(digits.slice(0, 2)), month: Number(digits.slice(2, 4)), day: Number(digits.slice(4)) },
      { overflow: "reject" },
    ).toString();
  } catch {
    return null; // "261345" is not a date, so not a fake show
  }
}

/** A fake show, rebuilt from its date. Fields the generator doesn't make are "not stated" (null). */
export function fakeShow(id: number): ShowDetail | null {
  const date = dateOfShowId(id);
  if (date === null) return null;
  // At the +200 size, which holds the +30 shows too, so either study's id is found (stress.ts).
  const show = padWithFakeVenues([], date, date, true).find((s) => s.id === id);
  if (!show) return null;
  return { ...show, event: null, original_url: null, age_restriction: null, serves_alcohol: null, setting: null, seating: null };
}

/** A fake venue: a name and nothing else, because nothing else about it would be true. */
export function fakeVenue(id: number, metro: MetroSummary | null): VenueDetail | null {
  const name = FAKE_VENUE_NAMES[id - VENUE_BASE];
  if (name === undefined || metro === null) return null;
  return {
    id,
    metro,
    name,
    // Required by the type; an empty URL fails httpUrlOrNull, so no link is drawn.
    calendar_url: "",
    photo_url: null,
    address: null,
    phone_numbers: [],
    emails: [],
    website: null,
    extra_metadata: {},
  };
}

/** A fake artist: a name and nothing else. */
export function fakeArtist(id: number): ArtistDetail | null {
  const name = FAKE_ARTIST_NAMES[id - ARTIST_BASE];
  if (name === undefined) return null;
  return { id, name, photo_url: null, website: null, hometown: null, format: null, repertoire: null, extra_metadata: {} };
}

/**
 * A fake venue's or artist's shows over a window the API chose (start..end inclusive): the same
 * shows the calendar draws for those dates with +30 on.
 */
export function fakeShowsFor(
  who: { venueId: number } | { artistId: number },
  start: string,
  end: string,
): ShowSummary[] {
  // The +200 size on purpose: a +30 venue or artist has the same shows at either size, and a
  // +200 one exists only there (stress.ts).
  const all = padWithFakeVenues([], start, end, true);
  return "venueId" in who
    ? all.filter((s) => s.venue.id === who.venueId)
    : all.filter((s) => s.lineup.some((e) => e.artist.id === who.artistId));
}
