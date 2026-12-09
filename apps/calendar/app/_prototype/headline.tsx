/**
 * PROTOTYPE (ux/calendar-layouts), variant B2: the home page's headline, a hero line.
 *
 * "Live music" said what the site is, which the header already does. The headline is one big,
 * bold statement about what is ON, with a little personality. It is still the page's <h1>, so
 * whatever it says, it names what the list below holds (and it never says anything untrue):
 *
 *   tonight                 "12 shows tonight. Pick a room."  ·  "11 stages lit up tonight."
 *   nothing tonight         "Quiet night. 19 shows tomorrow."
 *   one scene               "23 punk & hardcore shows coming up."
 *   one venue               "Eagles 38 has 10 shows coming up."
 *   one artist              "Catch Jaedyn James twice."
 *   other filter mixes      "5 shows fit the bill."
 *   a month                 "481 shows in October."
 *   a later window          "371 more shows, Oct 26 – Nov 22."
 *
 * Most cases have several phrasings, and each page load picks one at random, so the hero feels
 * alive on a reload. This is a Server Component rendered per request (the page is dynamic), so
 * the random pick happens once on the server and there is no hydration mismatch to worry about;
 * every phrasing in a set states the same facts. Everything is counted from
 * the shows already on the page: no extra request, and it can't disagree with the list.
 * The supporting numbers (range, show and venue counts) stay in the summary line under the
 * filters, so the hero can stay one line.
 */
import { Temporal } from "@js-temporal/polyfill";
import type { CalendarFilters } from "@/lib/calendar-href";
import type { ShowSummary } from "@/lib/types";

const monthDay = (d: string) => Temporal.PlainDate.from(d).toLocaleString("en-US", { month: "short", day: "numeric" });
const shortDate = (d: string) => Temporal.PlainDate.from(d).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric" });
const shows = (n: number) => `${n} ${n === 1 ? "show" : "shows"}`;
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

// One of several phrasings, at random: a new one on each load (see the docstring).
function pick<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)]!;
}

function headline({
  shows: list,
  start,
  end,
  today,
  filters,
  from,
  sceneLabels,
  venueName,
  artistName,
}: {
  shows: ShowSummary[];
  start: string;
  end: string;
  today: string | null;
  filters: CalendarFilters;
  from: string | null;
  sceneLabels: string[];
  venueName: (id: number) => string | undefined;
  artistName: (id: number) => string | undefined;
}): string {
  // Sorted by date: with +30 on, the fake shows are appended after the real ones.
  const upcoming = (today ? list.filter((s) => s.date >= today) : [...list]).sort((a, b) => a.date.localeCompare(b.date));

  // Away from the default window: what's in it, and which window it is.
  if (filters.month) {
    const month = Temporal.PlainDate.from(`${filters.month}-01`).toLocaleString("en-US", { month: "long" });
    return list.length
      ? pick([`${shows(list.length)} in ${month}.`, `${month}: ${shows(list.length)} and counting.`, `${month} has ${shows(list.length)} on the books.`])
      : `Nothing listed in ${month} yet.`;
  }
  if (from) {
    return list.length
      ? pick([`${list.length} more shows, ${monthDay(start)} – ${monthDay(end)}.`, `Planning ahead? ${shows(list.length)} by ${monthDay(end)}.`])
      : `Nothing listed ${monthDay(start)} – ${monthDay(end)} yet.`;
  }

  const n = upcoming.length;
  const { venueIds, artistIds } = filters;
  const filterCount = venueIds.length + artistIds.length + sceneLabels.length;
  if (filterCount > 0) {
    if (filterCount === 1 && sceneLabels.length === 1) {
      // Only shows that MATCHED the scene: with untagged shows included, the list holds more
      // than "punk" shows, and the headline must not claim them (page.tsx tags each match).
      const n = upcoming.filter((s) => (s as ShowSummary & { protoMatch?: string }).protoMatch).length;
      const scene = sceneLabels[0]!.toLowerCase();
      if (!n) return `No ${scene} shows on the books yet.`;
      const noun = n === 1 ? "show" : "shows";
      return pick([`${n} ${scene} ${noun} coming up.`, `Your scene: ${n} ${scene} ${noun}.`, `${n} ${scene} ${noun}. Get loud.`]);
    }
    const venue = filterCount === 1 && venueIds.length === 1 ? venueName(venueIds[0]!) : undefined;
    if (venue) {
      if (!n) return `Nothing on the books at ${venue} yet.`;
      return pick([`${venue} has ${shows(n)} coming up.`, `${shows(n)} at ${venue}. See you there.`]);
    }
    const artist = filterCount === 1 && artistIds.length === 1 ? artistName(artistIds[0]!) : undefined;
    if (artist) {
      if (!n) return `${artist} isn't booked right now.`;
      return pick([`Catch ${artist} ${times(n)}.`, `${artist}, live, ${times(n)}.`]);
    }
    if (n === 0) return "Nothing fits that bill. Loosen a filter?";
    return n === 1 ? pick(["One show fits the bill.", "Just the one. Go."]) : pick([`${n} shows fit the bill.`, `Narrowed it down: ${n} shows.`]);
  }

  if (!today) return `${shows(list.length)} through ${monthDay(end)}.`;

  const tonight = list.filter((s) => s.date === today);
  const venues = new Set(tonight.map((s) => s.venue.id)).size;
  if (tonight.length === 0) {
    const next = upcoming[0]?.date;
    if (!next) return "Quiet night. Quiet month, too.";
    const nextCount = upcoming.filter((s) => s.date === next).length;
    const tomorrow = Temporal.PlainDate.from(today).add({ days: 1 }).toString();
    return next === tomorrow
      ? pick([`Quiet night. ${shows(nextCount)} tomorrow.`, `Rest up. ${shows(nextCount)} tomorrow.`])
      : pick([`Quiet night. Next show: ${shortDate(next)}.`, `Rest up. Next show: ${shortDate(next)}.`]);
  }
  if (tonight.length === 1) return pick(["Just one show tonight. Make it count.", "One show tonight. Easy choice."]);
  return pick([
    `${tonight.length} shows tonight. Pick a room.`,
    `${venues} ${venues === 1 ? "stage" : "stages"} lit up tonight.`,
    `Tonight: ${tonight.length} shows, zero excuses.`,
    `${tonight.length} reasons to go out tonight.`,
    `${tonight.length} shows tonight. Your couch will understand.`,
    `${venues} ${venues === 1 ? "room" : "rooms"}, ${tonight.length} shows, one night.`,
  ]);
}

export function Headline(props: Parameters<typeof headline>[0]) {
  return (
    <h1 className="mb-10 mt-6 max-w-[20ch] text-4xl sm:mb-14 sm:mt-12 font-semibold leading-[1.05] tracking-[-0.02em] [text-wrap:balance] sm:text-6xl">
      {headline(props)}
    </h1>
  );
}
