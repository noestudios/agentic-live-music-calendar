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
 * Where there are several phrasings, the day picks one (a seed from the date), so the line
 * changes from day to day but not from one page load to the next. Everything is counted from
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

// One of several phrasings, chosen by the date: stable within a day, different across days.
function pick<T>(seed: string, options: T[]): T {
  const n = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return options[n % options.length]!;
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
  const seed = today ?? start;
  // Sorted by date: with +30 on, the fake shows are appended after the real ones.
  const upcoming = (today ? list.filter((s) => s.date >= today) : [...list]).sort((a, b) => a.date.localeCompare(b.date));

  // Away from the default window: what's in it, and which window it is.
  if (filters.month) {
    const month = Temporal.PlainDate.from(`${filters.month}-01`).toLocaleString("en-US", { month: "long" });
    return list.length ? `${shows(list.length)} in ${month}.` : `Nothing listed in ${month} yet.`;
  }
  if (from) {
    return list.length ? `${list.length} more shows, ${monthDay(start)} – ${monthDay(end)}.` : `Nothing listed ${monthDay(start)} – ${monthDay(end)} yet.`;
  }

  const n = upcoming.length;
  const { venueIds, artistIds } = filters;
  const filterCount = venueIds.length + artistIds.length + sceneLabels.length;
  if (filterCount > 0) {
    if (filterCount === 1 && sceneLabels.length === 1) {
      // Only shows that MATCHED the scene: with untagged shows included, the list holds more
      // than "punk" shows, and the headline must not claim them (page.tsx tags each match).
      const n = upcoming.filter((s) => (s as ShowSummary & { protoMatch?: string }).protoMatch).length;
      return n ? `${n} ${sceneLabels[0]!.toLowerCase()} ${n === 1 ? "show" : "shows"} coming up.` : `No ${sceneLabels[0]!.toLowerCase()} shows on the books yet.`;
    }
    const venue = filterCount === 1 && venueIds.length === 1 ? venueName(venueIds[0]!) : undefined;
    if (venue) return n ? `${venue} has ${shows(n)} coming up.` : `Nothing on the books at ${venue} yet.`;
    const artist = filterCount === 1 && artistIds.length === 1 ? artistName(artistIds[0]!) : undefined;
    if (artist) return n ? `Catch ${artist} ${times(n)}.` : `${artist} isn't booked right now.`;
    return n === 0 ? "Nothing fits that bill. Loosen a filter?" : n === 1 ? "One show fits the bill." : `${n} shows fit the bill.`;
  }

  if (!today) return `${shows(list.length)} through ${monthDay(end)}.`;

  const tonight = list.filter((s) => s.date === today);
  const venues = new Set(tonight.map((s) => s.venue.id)).size;
  if (tonight.length === 0) {
    const next = upcoming[0]?.date;
    if (!next) return "Quiet night. Quiet month, too.";
    const nextCount = upcoming.filter((s) => s.date === next).length;
    const tomorrow = Temporal.PlainDate.from(today).add({ days: 1 }).toString();
    return next === tomorrow ? `Quiet night. ${shows(nextCount)} tomorrow.` : `Quiet night. Next show: ${shortDate(next)}.`;
  }
  if (tonight.length === 1) return "Just one show tonight. Make it count.";
  return pick(seed, [
    `${tonight.length} shows tonight. Pick a room.`,
    `${venues} ${venues === 1 ? "stage" : "stages"} lit up tonight.`,
    `Tonight: ${tonight.length} shows, zero excuses.`,
    `${tonight.length} reasons to go out tonight.`,
  ]);
}

export function Headline(props: Parameters<typeof headline>[0]) {
  return (
    <h1 className="max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.02em] [text-wrap:balance] sm:text-6xl">
      {headline(props)}
    </h1>
  );
}
