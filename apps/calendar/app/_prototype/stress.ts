/**
 * PROTOTYPE ONLY: pad a real show list with made-up venues and shows, so each
 * layout can be judged at the scale Beta3 is heading for (30+ venues) instead
 * of the 4 the sample data has.
 *
 * Two sizes. "+30" is a Twin Cities beta. "+200" adds about 220 more venues on top of it,
 * for a big metro (Ari, December 11, 2026: 35 is not the cap; New York, Chicago, Austin or
 * Los Angeles may have far more). The +200 shows use only their own venues and artists, so
 * the +30 venues and artists have the same shows at either size, and a fake id can be
 * rebuilt without knowing which size drew it (fake-records.ts).
 *
 * About 30% of fake shows are not an ordinary music bill: a named night with no artist, an
 * open mic, comedy or karaoke (kinds.ts). Those keep no lineup, or only a host.
 *
 * Deterministic (a seeded generator), so a screenshot today matches one taken
 * tomorrow. Fake ids are large (date-based) and encode where they came from, so
 * fake-records.ts can rebuild a show, venue or artist page from the id alone (with +30 on).
 */
import { Temporal } from "@js-temporal/polyfill";
import type { ShowSummary } from "@/lib/types";
import { showFacts } from "./kinds";

const BASE_VENUE_NAMES = [
  // Order matters: a venue's id is 90000 + its index here.
  "331 Club", "Amsterdam Bar & Hall", "Aster Cafe", "Berlin", "Cedar Cultural Center",
  "Palmer's Bar", "Dakota", "Eagles 38", "Green Room", "Hook & Ladder Theater",
  "Icehouse", "Turf Club", "Khyber Pass", "Larkin's", "Mortimer's Upstairs",
  "Parkway Theater", "Pillar Forum", "Schooner Tavern", "Seventh Street Saloon", "Underground Music Cafe",
  "Uptown VFW", "Viking Bar", "White Bear Center", "Whiskey Junction", "Zhora Darling Annex",
  "Driftwood Char Bar", "Caydence", "Bryant-Lake Bowl", "Can Can Wonderland", "Crooners",
];
const BASE_ARTIST_NAMES = [
  // Order matters: an artist's id is 95000 + its index here.
  "Dust Signals", "The Low Arcs", "Maple Static", "Juniper Fox", "Hollow Pines", "Night Ferry",
  "Glass Owls", "Copper Saints", "Lake Effect", "Sister Comet", "Ruby Garage", "Tin Lantern",
  "The Northerlies", "Vera Lane", "Paper Kites Club", "Iron Range Choir", "DJ Moth", "Soft Engine",
  "Prairie Ghosts", "The Hopewells", "Velvet Snow", "Kid Bramble", "Sundog", "Halloway Trio",
];

// The +200 study's own venues and artists: two word lists multiplied out, so there are enough
// distinct names without typing 500 of them. They read as plausible, not as real places.
const cross = (first: string[], second: string[]) => first.flatMap((a) => second.map((b) => `${a} ${b}`));
const BIG_VENUE_NAMES = cross(
  ["Blue", "Copper", "Lucky", "Northside", "Riverside", "Midtown", "Old Town", "Little", "Golden", "Rusty", "Electric", "Paper", "Velvet", "Iron", "Corner", "Union"],
  ["Door", "Lantern", "Room", "Tavern", "Hall", "Lounge", "Parlor", "Social Club", "Taproom", "Cellar", "Ballroom", "Garage", "Stage", "Saloon"],
);
const BIG_ARTIST_NAMES = cross(
  ["Silver", "Burnt", "Northern", "Cheap", "Lonesome", "Neon", "Quiet", "Wild", "Second", "Static", "Honey", "Crooked", "Midnight", "Plastic", "Winter", "Loud", "Slow", "Gravel", "Summer", "Broken"],
  ["Rivers", "Motel", "Daughters", "Radio", "Wolves", "Parade", "Machine", "Orchard", "Thieves", "Company", "Weather", "Hearts", "Committee", "Arcade", "Brothers", "Revival"],
);

// The base names first, so every id the +30 study ever made still means the same venue or artist.
export const FAKE_VENUE_NAMES = [...BASE_VENUE_NAMES, ...BIG_VENUE_NAMES];
export const FAKE_ARTIST_NAMES = [...BASE_ARTIST_NAMES, ...BIG_ARTIST_NAMES];

const TIMES = ["19:00:00", "19:30:00", "20:00:00", "20:00:00", "21:00:00", "21:30:00", "22:00:00", null];

// Share of made-up shows that state a start time.
const TIMED_PERCENT = 35;

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** One made-up show. Draws from `rand` in a fixed order, so the +30 shows never change. */
function fakeShowAt(
  rand: () => number,
  id: number,
  date: string,
  venueName: string,
  artistPool: string[],
): ShowSummary {
  const acts = 1 + Math.floor(rand() * 3);
  const drawn = TIMES[Math.floor(rand() * TIMES.length)];
  // "The majority of shows don't list explicit times" (Ari, December 11, 2026), most of all at
  // the casual end. The first version of this study gave seven shows in eight a time, which
  // flattered every layout that sorts by time. Now about a third keep theirs. Decided by a hash
  // of the id and not by `rand`, so nothing else about a made-up show changes.
  const time = (Math.imul(id + 5, 3266489917) >>> 0) % 100 < TIMED_PERCENT ? drawn : null;
  const price = rand();
  // Distinct artists per lineup; the id is tied to the name so one artist is one id everywhere.
  const lineup = [...artistPool].sort(() => rand() - 0.5).slice(0, acts).map((name, i) => ({
    artist: { id: 95000 + FAKE_ARTIST_NAMES.indexOf(name), name },
    start_time: null,
    sequence_number: i + 1,
  }));
  // What kind of night it is decides who is on the bill (kinds.ts): everyone, a host, or nobody.
  const keep = showFacts(id).acts;
  return {
    id,
    date,
    start_time: time,
    end_time: null,
    venue: { id: 90000 + FAKE_VENUE_NAMES.indexOf(venueName), name: venueName },
    lineup: keep === "all" ? lineup : keep === "host" ? lineup.slice(0, 1) : [],
    admission_advance: price > 0.5 ? `${10 + Math.floor(rand() * 20)}.00` : null,
    admission_day: null,
    free_admission: price < 0.15 ? true : null,
    image_url: null,
  };
}

/**
 * The real shows plus the made-up ones for each date in start..end. `big` adds the +200
 * study's shows on top of the +30 ones.
 *
 * Fake show ids are dayNumber * 1000 + n: the +30 shows count up from 0 and the +200 shows
 * from 100, so the two never collide and a date holds up to 900 of the latter.
 */
export function padWithFakeVenues(shows: ShowSummary[], start: string, end: string, big = false): ShowSummary[] {
  const out = [...shows];
  for (let d = Temporal.PlainDate.from(start); Temporal.PlainDate.compare(d, end) <= 0; d = d.add({ days: 1 })) {
    const date = d.toString();
    // Seeded per DATE, not per window, so a night looks the same on the
    // calendar and on its own night page. Ids are per date too.
    const dayNumber = Number(date.replaceAll("-", "").slice(2)); // 2026-10-09 -> 261009
    const rand = rng(dayNumber);
    let id = dayNumber * 1000;
    // Weekends are busy, Mondays are quiet: roughly what a real metro looks like (1 = Mon … 7 = Sun).
    const busy = d.dayOfWeek === 5 || d.dayOfWeek === 6 ? 26 : d.dayOfWeek === 4 ? 16 : d.dayOfWeek === 1 ? 3 : 9;
    const count = Math.max(0, Math.round(busy * (0.7 + rand() * 0.6)));
    const venues = [...BASE_VENUE_NAMES].sort(() => rand() - 0.5).slice(0, count);
    for (const name of venues) out.push(fakeShowAt(rand, id++, date, name, BASE_ARTIST_NAMES));

    if (!big) continue;
    // The +200 shows: their own generator (so the +30 shows above are the same with or without
    // them), their own venues and artists, and the same weekly shape at about six times the size.
    const bigRand = rng(dayNumber + 7_000_000);
    let bigId = dayNumber * 1000 + 100;
    const bigBusy = d.dayOfWeek === 5 || d.dayOfWeek === 6 ? 150 : d.dayOfWeek === 4 ? 95 : d.dayOfWeek === 1 ? 30 : 60;
    const bigCount = Math.min(BIG_VENUE_NAMES.length, Math.round(bigBusy * (0.8 + bigRand() * 0.4)));
    const bigVenues = [...BIG_VENUE_NAMES].sort(() => bigRand() - 0.5).slice(0, bigCount);
    for (const name of bigVenues) out.push(fakeShowAt(bigRand, bigId++, date, name, BIG_ARTIST_NAMES));
  }
  return out;
}

/**
 * The calendar's data with +30 on, filters included. The fake venues and artists have to
 * behave like real ones in the pickers, or the "30 venues" study only tests the calendar and
 * not the filters (the pickers would still list the sample data's 4 venues and 10 artists).
 * The API knows nothing about fake ids, so with +30 on the filtering happens HERE, on the
 * padded list, using the API's own rules: OR within a picker, AND across pickers
 * (api-contract.md). `base` must be the window's shows with NO venue or artist filter.
 *
 * Returns what page.tsx needs: the shows to draw, the lists each picker counts against
 * (every other filter applied, its own not: facets.ts), and the option lists with the fake
 * venues and artists merged in, alphabetically, like the API's.
 */
export function stressedCalendar({
  base,
  start,
  end,
  venueIds,
  artistIds,
  venues,
  artists,
  big = false,
}: {
  base: ShowSummary[];
  start: string;
  end: string;
  venueIds: number[];
  artistIds: number[];
  venues: { id: number; name: string }[];
  artists: { id: number; name: string }[];
  /** The +200 study on top of the +30 one. */
  big?: boolean;
}) {
  const padded = padWithFakeVenues(base, start, end, big);
  const inVenues = (s: ShowSummary) => venueIds.length === 0 || venueIds.includes(s.venue.id);
  const inArtists = (s: ShowSummary) => artistIds.length === 0 || s.lineup.some((e) => artistIds.includes(e.artist.id));

  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en-US");
  const allVenues = new Map(venues.map((v) => [v.id, v]));
  const allArtists = new Map(artists.map((a) => [a.id, a]));
  for (const s of padded) {
    if (!allVenues.has(s.venue.id)) allVenues.set(s.venue.id, s.venue);
    for (const e of s.lineup) if (!allArtists.has(e.artist.id)) allArtists.set(e.artist.id, e.artist);
  }

  return {
    shows: padded.filter((s) => inVenues(s) && inArtists(s)),
    forVenues: padded.filter(inArtists),
    forArtists: padded.filter(inVenues),
    venues: [...allVenues.values()].sort(byName),
    artists: [...allArtists.values()].sort(byName),
  };
}
