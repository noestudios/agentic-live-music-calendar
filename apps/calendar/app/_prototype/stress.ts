/**
 * PROTOTYPE ONLY: pad a real show list with made-up venues and shows, so each
 * layout can be judged at the scale Beta3 is heading for (30+ venues) instead
 * of the 4 the sample data has.
 *
 * Deterministic (a seeded generator), so a screenshot today matches one taken
 * tomorrow. Fake ids are large (date-based); their links go to 404 pages, which is fine
 * for a layout study.
 */
import { Temporal } from "@js-temporal/polyfill";
import type { ShowSummary } from "@/lib/types";

const VENUE_NAMES = [
  "331 Club", "Amsterdam Bar & Hall", "Aster Cafe", "Berlin", "Cedar Cultural Center",
  "Palmer's Bar", "Dakota", "Eagles 38", "Green Room", "Hook & Ladder Theater",
  "Icehouse", "Turf Club", "Khyber Pass", "Larkin's", "Mortimer's Upstairs",
  "Parkway Theater", "Pillar Forum", "Schooner Tavern", "Seventh Street Saloon", "Underground Music Cafe",
  "Uptown VFW", "Viking Bar", "White Bear Center", "Whiskey Junction", "Zhora Darling Annex",
  "Driftwood Char Bar", "Caydence", "Bryant-Lake Bowl", "Can Can Wonderland", "Crooners",
];
const ARTISTS = [
  "Dust Signals", "The Low Arcs", "Maple Static", "Juniper Fox", "Hollow Pines", "Night Ferry",
  "Glass Owls", "Copper Saints", "Lake Effect", "Sister Comet", "Ruby Garage", "Tin Lantern",
  "The Northerlies", "Vera Lane", "Paper Kites Club", "Iron Range Choir", "DJ Moth", "Soft Engine",
  "Prairie Ghosts", "The Hopewells", "Velvet Snow", "Kid Bramble", "Sundog", "Halloway Trio",
];
const TIMES = ["19:00:00", "19:30:00", "20:00:00", "20:00:00", "21:00:00", "21:30:00", "22:00:00", null];

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

export function padWithFakeVenues(shows: ShowSummary[], start: string, end: string): ShowSummary[] {
  const out = [...shows];
  for (let d = Temporal.PlainDate.from(start); Temporal.PlainDate.compare(d, end) <= 0; d = d.add({ days: 1 })) {
    const date = d.toString();
    // Seeded per DATE, not per window, so a night looks the same on the
    // calendar and on its own night page. Ids are per date too.
    const dayNumber = Number(date.replaceAll("-", "").slice(2)); // 2026-10-09 -> 261009
    const rand = rng(dayNumber);
    let id = dayNumber * 100;
    // Weekends are busy, Mondays are quiet: roughly what a real metro looks like (1 = Mon … 7 = Sun).
    const busy = d.dayOfWeek === 5 || d.dayOfWeek === 6 ? 26 : d.dayOfWeek === 4 ? 16 : d.dayOfWeek === 1 ? 3 : 9;
    const count = Math.max(0, Math.round(busy * (0.7 + rand() * 0.6)));
    const venues = [...VENUE_NAMES].sort(() => rand() - 0.5).slice(0, count);
    for (const name of venues) {
      const venueId = 90000 + VENUE_NAMES.indexOf(name);
      const acts = 1 + Math.floor(rand() * 3);
      const time = TIMES[Math.floor(rand() * TIMES.length)];
      const price = rand();
      out.push({
        id: id++,
        date,
        start_time: time,
        end_time: null,
        venue: { id: venueId, name },
        // Distinct artists per lineup; the id is tied to the name so one artist is one id everywhere.
        lineup: [...ARTISTS].sort(() => rand() - 0.5).slice(0, acts).map((name, i) => ({
          artist: { id: 95000 + ARTISTS.indexOf(name), name },
          start_time: null,
          sequence_number: i + 1,
        })),
        admission_advance: price > 0.5 ? `${10 + Math.floor(rand() * 20)}.00` : null,
        admission_day: null,
        free_admission: price < 0.15 ? true : null,
        image_url: null,
      });
    }
  }
  return out;
}
