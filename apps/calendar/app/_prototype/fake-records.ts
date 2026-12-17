/**
 * PROTOTYPE ONLY: the detail records behind the +30 study's made-up shows, venues and artists,
 * so their links open a real page instead of a 404. Venues and artists are filled in to
 * three levels (full, partial, a name only): see detailLevel below.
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
import { SAMPLE_POSTERS } from "./posters";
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

// ---- how much is filled in -------------------------------------------------------------------
//
// Round one gave every made-up venue and artist a name and nothing else. Ari's plan (call of
// December 17, 2026) is to fill in Minneapolis by hand and leave other metros to their users,
// so real pages will range from complete to bare. The made-up records now cover that range:
// about three in ten are full, a third are partial and the rest are a name only.
//
// Only the study's made-up records get made-up details; what the API returns is left as it is.
// Some made-up venues borrow a real room's name, so every value is plainly fake: example.com
// sites and mail, 555-01xx phone numbers, streets called Sample, Example and Placeholder.

export type DetailLevel = "full" | "partial" | "empty";

function hash(n: number, salt: number) {
  return Math.imul(n + salt, 2654435761) >>> 0;
}

/** How much of a made-up venue's or artist's page is filled in. The same id always answers the same. */
export function detailLevel(id: number): DetailLevel {
  const v = hash(id, 31) % 100;
  return v < 30 ? "full" : v < 65 ? "partial" : "empty";
}

function pick<T>(list: readonly T[], id: number, salt: number): T {
  return list[hash(id, salt) % list.length]!;
}

function slug(name: string) {
  return name.toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "");
}

// Not real streets, on purpose: several made-up venues borrow a real room's name (stress.ts),
// and a believable wrong address for a real room would be misinformation.
const STREETS = ["Sample Ave NE", "Example St", "Placeholder Ave S", "Demo St NE", "Sample Blvd", "Example Ave N"];
const VENUE_TYPES = ["bar", "bar", "club", "theater", "coffeehouse", "other"] as const;
// A type that does not argue with the name: "Aster Cafe" is not a theater.
function typeFor(name: string, id: number) {
  if (/cafe|coffee/i.test(name)) return "coffeehouse" as const;
  if (/theat/i.test(name)) return "theater" as const;
  if (/club/i.test(name)) return "club" as const;
  if (/bar|saloon|tavern|pub|lounge/i.test(name)) return "bar" as const;
  return pick(VENUE_TYPES, id, 17);
}
const HOMETOWNS = ["Minneapolis, MN", "St. Paul, MN", "Duluth, MN", "Northfield, MN", "Mankato, MN", "Eau Claire, WI", "Fargo, ND", "Minneapolis, MN"];
const FORMATS = ["solo", "duo", "trio", "band", "band"] as const;
const REPERTOIRES = ["original", "original", "cover", "both_other"] as const;

/**
 * A fake venue, filled in to its level. Full: everything but a photo (there are no stand-in
 * pictures of rooms). Partial: an address, and for some a type or a website: what a first visitor
 * might add. Empty: a name.
 */
export function fakeVenue(id: number, metro: MetroSummary | null): VenueDetail | null {
  const name = FAKE_VENUE_NAMES[id - VENUE_BASE];
  if (name === undefined || metro === null) return null;
  const bare: VenueDetail = {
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
  const level = detailLevel(id);
  if (level === "empty") return bare;
  const site = `https://${slug(name)}.example.com`;
  const address = `${1000 + (hash(id, 7) % 3000)} ${pick(STREETS, id, 11)}, Minneapolis, MN`;
  if (level === "partial") {
    const bits = hash(id, 13);
    return {
      ...bare,
      address,
      venue_type: bits & 1 ? typeFor(name, id) : null,
      website: bits & 2 ? site : null,
    };
  }
  const type = typeFor(name, id);
  return {
    ...bare,
    calendar_url: `${site}/calendar`,
    address,
    phone_numbers: [`+1-612-555-01${String(hash(id, 19) % 100).padStart(2, "0")}`],
    emails: [`booking@${slug(name)}.example.com`],
    website: site,
    venue_type: type,
    age_restriction: type === "coffeehouse" || type === "theater" ? "all_ages" : "twenty_one_plus",
    serves_alcohol: type !== "coffeehouse",
    setting: hash(id, 23) % 6 === 0 ? "both" : "indoor",
    seating: type === "theater" || type === "coffeehouse" ? "seated" : pick(["standing", "standing", "both"] as const, id, 29),
  };
}

/**
 * A fake artist, filled in to its level. Full: every field, with a stand-in picture (a link
 * to a real venue's file, as the posters are: it is not this artist). Partial: one or two
 * facts. Empty: a name.
 */
export function fakeArtist(id: number): ArtistDetail | null {
  const name = FAKE_ARTIST_NAMES[id - ARTIST_BASE];
  if (name === undefined) return null;
  const bare: ArtistDetail = { id, name, photo_url: null, website: null, hometown: null, format: null, repertoire: null, extra_metadata: {} };
  const level = detailLevel(id);
  if (level === "empty") return bare;
  const site = `https://${slug(name)}.example.com`;
  if (level === "partial") {
    // 1, 2 or 3: never 0, so a partial page always has something.
    const bits = (hash(id, 13) % 3) + 1;
    return {
      ...bare,
      hometown: bits & 1 ? pick(HOMETOWNS, id, 37) : null,
      website: bits & 2 ? site : null,
    };
  }
  return {
    ...bare,
    photo_url: pick(SAMPLE_POSTERS, id, 41).url,
    website: site,
    hometown: pick(HOMETOWNS, id, 37),
    format: pick(FORMATS, id, 43),
    repertoire: pick(REPERTOIRES, id, 47),
  };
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
