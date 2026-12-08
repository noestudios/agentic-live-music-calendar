/**
 * PROTOTYPE (ux/calendar-layouts), variant B2: the home page's headline.
 *
 * "Live music" said what the site is, which the header already does. The headline now says
 * what is ON: a live count that changes with the context, plus one muted line of supporting
 * numbers. It stays the page's <h1>, so it always names what the list below holds:
 *
 *   default dates, no filters   "12 shows tonight"          at 11 venues · 31 this weekend · 418 through Oct 25
 *   ... and nothing tonight     "Nothing listed tonight"    19 shows tomorrow
 *   one venue picked            "13 upcoming at Eagles 38"  next: Fri, Oct 9
 *   one artist picked           "Dust Signals: 2 upcoming"  next: Fri, Oct 9
 *   other filter mixes          "5 shows match"             at 3 venues · next: Fri, Oct 9
 *   a month                     "November 2026"             371 shows at 31 venues · 24 artists
 *   a later window              "Oct 26 – Nov 22"           (the same)
 *
 * Everything is computed from the shows already on the page: no extra request, and the
 * numbers can't disagree with the list. "Through Oct 25" (the window's last day, from the
 * server) rather than "in the next four weeks": the window's length is the server's to set.
 */
import { Temporal } from "@js-temporal/polyfill";
import type { CalendarFilters } from "@/lib/calendar-href";
import { formatMonthLabel } from "@/lib/dates";
import type { ShowSummary } from "@/lib/types";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const shortDate = (d: string) => Temporal.PlainDate.from(d).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric" });
const monthDay = (d: string) => Temporal.PlainDate.from(d).toLocaleString("en-US", { month: "short", day: "numeric" });

function venueCount(shows: ShowSummary[]) {
  return new Set(shows.map((s) => s.venue.id)).size;
}
function artistCount(shows: ShowSummary[]) {
  return new Set(shows.flatMap((s) => s.lineup.map((e) => e.artist.id))).size;
}

// The first Friday-to-Sunday from `today` on (today itself if it is one of those days).
function weekendDates(today: string): string[] {
  let d = Temporal.PlainDate.from(today);
  while (d.dayOfWeek < 5) d = d.add({ days: 1 });
  const out: string[] = [];
  for (; d.dayOfWeek <= 7 && out.length < 3; d = d.add({ days: 1 })) {
    out.push(d.toString());
    if (d.dayOfWeek === 7) break;
  }
  return out;
}

function headline({
  shows,
  start,
  end,
  today,
  filters,
  from,
  venueName,
  artistName,
}: {
  shows: ShowSummary[];
  start: string;
  end: string;
  today: string | null;
  filters: CalendarFilters;
  from: string | null;
  venueName: (id: number) => string | undefined;
  artistName: (id: number) => string | undefined;
}): { title: string; sub: string | null } {
  const narrowed = filters.venueIds.length + filters.artistIds.length > 0;
  // Sorted by date: with +30 on, the fake shows are appended after the real ones.
  const upcoming = (today ? shows.filter((s) => s.date >= today) : [...shows]).sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0]?.date;
  const nextText = next ? `next: ${next === today ? "tonight" : shortDate(next)}` : null;

  // Away from the default window: name the window, then what's in it.
  if (filters.month || from) {
    const title = filters.month
      ? formatMonthLabel(Number(filters.month.slice(0, 4)), Number(filters.month.slice(5, 7)))
      : `${monthDay(start)} – ${monthDay(end)}`;
    const sub = shows.length
      ? `${plural(shows.length, "show")} at ${plural(venueCount(shows), "venue")} · ${plural(artistCount(shows), "artist")}`
      : "Nothing listed for these dates";
    return { title, sub };
  }

  if (narrowed) {
    const onlyVenue = filters.venueIds.length === 1 && filters.artistIds.length === 0 ? venueName(filters.venueIds[0]!) : undefined;
    const onlyArtist = filters.artistIds.length === 1 && filters.venueIds.length === 0 ? artistName(filters.artistIds[0]!) : undefined;
    const n = upcoming.length;
    if (onlyVenue) return { title: `${n} upcoming at ${onlyVenue}`, sub: nextText };
    if (onlyArtist) return { title: `${onlyArtist}: ${n} upcoming`, sub: nextText };
    return {
      title: n === 0 ? "No upcoming shows match" : `${plural(n, "show")} ${n === 1 ? "matches" : "match"}`,
      sub: n === 0 ? null : [`at ${plural(venueCount(upcoming), "venue")}`, nextText].filter(Boolean).join(" · "),
    };
  }

  if (!today) return { title: `${plural(shows.length, "show")} through ${monthDay(end)}`, sub: null };

  const tonight = shows.filter((s) => s.date === today);
  const weekend = new Set(weekendDates(today));
  const weekendCount = shows.filter((s) => weekend.has(s.date)).length;
  const tonightIsWeekend = weekend.has(today);

  if (tonight.length === 0) {
    const tomorrow = Temporal.PlainDate.from(today).add({ days: 1 }).toString();
    const nextShows = next ? upcoming.filter((s) => s.date === next) : [];
    return {
      title: "Nothing listed tonight",
      sub: next ? `${plural(nextShows.length, "show")} ${next === tomorrow ? "tomorrow" : `on ${shortDate(next)}`}` : null,
    };
  }

  return {
    title: `${plural(tonight.length, "show")} tonight`,
    sub: [
      `at ${plural(venueCount(tonight), "venue")}`,
      // On a Friday to Sunday, "this weekend" includes tonight; still worth saying.
      weekendCount > tonight.length || !tonightIsWeekend ? `${weekendCount} this weekend` : null,
      `${upcoming.length} through ${monthDay(end)}`,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

export function Headline(props: Parameters<typeof headline>[0]) {
  const { title, sub } = headline(props);
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-[-0.01em] sm:text-4xl">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}
