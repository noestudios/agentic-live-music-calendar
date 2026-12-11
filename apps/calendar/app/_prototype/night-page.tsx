/**
 * PROTOTYPE · the night page: `/day/[date]` rethought (design discussion,
 * Dec 8, 2026). It keeps the stable URL, which is the page's real value: a
 * link to a night that works forever, nights outside the calendar's window, and
 * the landing spot for "what else is on that night?" from a show page.
 *
 *   header      eyebrow (the metro is in the site header), the night as the title, a count, and
 *               ‹ previous / Tonight / next › night navigation
 *   flyers      square poster tiles (real posters when available, generated
 *               flyers otherwise), the visual way into the night
 *   the list    B2's time-grouped rows (default), or grouped by venue with
 *               venue marks, for planning a night around a place
 *
 * Replaces CAL-6's three orderings with two: "by artist" duplicates the
 * artist filter. That's a requirement change for Ari to word.
 */
import Link from "next/link";
import { Temporal } from "@js-temporal/polyfill";
import { getShows } from "@/lib/api";
import { formatShowTime, metroTodayOrNull, nightSortKey } from "@/lib/dates";
import { getMetroOrNull } from "@/lib/metro";
import { formatAdmission, orderedLineup } from "@/lib/show-format";
import type { ShowSummary } from "@/lib/types";
import { ACCENT_TEXT, groupByTime, TimeGroups } from "./agenda-plus";
import { PosterTile } from "./poster-tile";
import { showHeading } from "./kinds";
import type { Scale } from "./layout-choice";
import { padWithFakeVenues } from "./stress";
import { VenueMark } from "./venue-mark";

export type NightView = "time" | "venue";
const MAX_FLYERS = 8;

const fmt = (d: Temporal.PlainDate, opts: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", opts);
const short = (d: Temporal.PlainDate) => fmt(d, { weekday: "short", month: "short", day: "numeric" });
// Phone label: weekday and day number only. Prev/next are adjacent nights, so the month is
// nearly always the one in the title; the full date is in the link's accessible name.
const tiny = (d: Temporal.PlainDate) => `${fmt(d, { weekday: "short" })} ${d.day}`;
const long = (d: Temporal.PlainDate) => fmt(d, { weekday: "long", month: "long", day: "numeric" });

function nightHref(date: string, view: NightView) {
  // By venue is the default (the bare URL): most listings state no time (Ari, December 11,
  // 2026), so a by-time night opens on a long "time not listed" pile.
  return view === "time" ? `/day/${date}?view=time` : `/day/${date}`;
}

// ---- grouped by venue -----------------------------------------------------------

function VenueGroups({ shows }: { shows: ShowSummary[] }) {
  const byVenue = new Map<number, ShowSummary[]>();
  for (const s of shows) byVenue.set(s.venue.id, [...(byVenue.get(s.venue.id) ?? []), s]);
  const groups = [...byVenue.values()].sort((a, b) => a[0]!.venue.name.localeCompare(b[0]!.venue.name, "en-US"));

  return (
    <ol className="grid gap-x-8 md:grid-cols-2">
      {groups.map((venueShows) => {
        const venue = venueShows[0]!.venue;
        return (
          <li key={venue.id} className="border-t py-3">
            <h3 className="flex items-center gap-2.5">
              <VenueMark venue={venue} size="md" />
              <Link href={`/venue/${venue.id}`} className="text-base font-semibold hover:underline">
                {venue.name}
              </Link>
              <span className="ml-auto text-sm text-muted-foreground">
                {venueShows.length} {venueShows.length === 1 ? "show" : "shows"}
              </span>
            </h3>
            <ul className="mt-1">
              {venueShows.map((show) => {
                const time = formatShowTime(show.date, show.start_time);
                const admission = formatAdmission(show);
                const lineup = orderedLineup(show.lineup);
                // The night's own name, the kind when it is not music, and who hosts (kinds.ts).
                const { heading, hosts, tag, noActs } = showHeading(show, lineup.map((e) => e.artist.name));
                return (
                  // One link per show, as on the calendar (ShowRow in agenda-plus.tsx): the time,
                  // lineup and price all go to the show page. The venue is this group's heading.
                  <li key={show.id}>
                    <Link
                      href={`/show/${show.id}`}
                      className="group relative -mx-2 grid grid-cols-[4.75rem_1fr_auto] gap-x-3 px-2 py-1.5 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-foreground sm:grid-cols-[5.5rem_1fr_auto]"
                    >
                      <span className={`pt-0.5 text-sm tabular-nums ${time ? "" : "text-muted-foreground"}`}>
                        {time ?? "Time TBA"}
                        <span className="sr-only">, </span>
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        <span className="block font-semibold leading-snug underline-offset-4 group-hover:underline">
                          {tag && (
                            <span className="mr-1.5 border border-foreground/50 px-1 text-[11px] uppercase tracking-[0.06em]">
                              {tag}
                              <span className="sr-only">: </span>
                            </span>
                          )}
                          {heading.map((name, i) => (
                            <span key={name}>
                              {i > 0 && (
                                <>
                                  <span aria-hidden="true" className="font-normal text-muted-foreground"> · </span>
                                  <span className="sr-only">, </span>
                                </>
                              )}
                              {name}
                            </span>
                          ))}
                        </span>
                        {(hosts.length > 0 || noActs) && (
                          <span className="block text-sm text-muted-foreground">
                            <span className="sr-only">, </span>
                            {hosts.length > 0 ? `Hosted by ${hosts.join(", ")}` : "No acts named"}
                          </span>
                        )}
                        {admission && (
                          <span className="block text-sm text-muted-foreground">
                            <span className="sr-only">, </span>
                            {admission}
                          </span>
                        )}
                      </span>
                      <span aria-hidden="true" className="self-center text-lg leading-none text-muted-foreground group-hover:text-foreground">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

// ---- the page ----------------------------------------------------------------------

export async function NightPage({ day, view, scale }: { day: string; view: NightView; scale: Scale }) {
  const [{ shows: realShows }, metro] = await Promise.all([getShows({ start: day, end: day }), getMetroOrNull()]);
  const shows = (scale > 0 ? padWithFakeVenues(realShows, day, day, scale === 200) : realShows).sort(
    (a, b) => nightSortKey(a.start_time) - nightSortKey(b.start_time) || a.venue.name.localeCompare(b.venue.name, "en-US"),
  );

  const date = Temporal.PlainDate.from(day);
  const today = metro ? metroTodayOrNull(metro.timezone) : null;
  const isToday = today !== null && Temporal.PlainDate.compare(date, today) === 0;
  const isPast = today !== null && Temporal.PlainDate.compare(date, today) < 0;
  const prev = date.subtract({ days: 1 });
  const next = date.add({ days: 1 });
  const venueCount = new Set(shows.map((s) => s.venue.id)).size;
  const nearby = shows.length === 0 ? await nearestNights(date) : null;

  // Flyers: real posters first, then the earliest shows, capped so the list
  // below stays reachable on a phone.
  const flyers = [...shows]
    .sort((a, b) => Number(Boolean(b.image_url)) - Number(Boolean(a.image_url)))
    .slice(0, MAX_FLYERS);

  // One fixed-width slot style for the three night buttons (see the nav below).
  const navSlot =
    "inline-flex min-h-9 items-center justify-center whitespace-nowrap border border-foreground px-1 text-xs font-semibold uppercase tracking-[0.06em] sm:w-[8.5rem] [a&]:hover:bg-foreground [a&]:hover:text-background";

  return (
    <article>
      {/* Header */}
      {/* Red only when it means "now": the one deliberate color in the chrome. */}
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {isToday ? <span className={ACCENT_TEXT}>Tonight</span> : isPast ? "Past night" : "Night of"}
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-[-0.01em] max-[359px]:text-2xl sm:text-4xl">
        {/* Phones always set the weekday and the date on two lines. Left to wrap, "Wednesday,
            September 30" took two lines and "Monday, October 12" one, which moved the night
            buttons below up and down while tapping through. */}
        <span className="max-sm:block">{fmt(date, { weekday: "long" })}</span>
        <span className="max-sm:hidden">, </span>
        <span className="max-sm:block">
          {fmt(date, { month: "long", day: "numeric" })}
          {today && date.year !== today.year && <span className="font-normal text-muted-foreground">, {date.year}</span>}
        </span>
      </h1>
      {/* Always one line tall, empty night or not, so the nav below sits at the same height on every night. */}
      <p className="mt-1 text-sm text-muted-foreground">
        {shows.length === 0 ? (
          "No shows listed"
        ) : (
          <>
            <span className="font-semibold text-foreground">
              {shows.length} {shows.length === 1 ? "show" : "shows"}
            </span>{" "}
            at {venueCount} {venueCount === 1 ? "venue" : "venues"}
          </>
        )}
      </p>

      {/* Night-to-night nav. Every slot has a FIXED width so the buttons never move while
          someone taps through nights: phones split the row into three equal columns (with a
          shorter "‹ Sun 11" label, since three full labels don't fit at 375px), wider screens
          use a width that fits the longest label in the year ("‹ Mon, Mar 30", measured at
          97px; 8.5rem leaves room). Tonight keeps its slot on every night: filled and not a
          link when this IS tonight ("you are here"), outlined and a link otherwise. */}
      <nav aria-label="Other nights" className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-4">
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
          <Link className={navSlot} href={nightHref(prev.toString(), view)} aria-label={`Previous night, ${long(prev)}`}>
            <span className="sm:hidden">‹ {tiny(prev)}</span>
            <span className="max-sm:hidden">‹ {short(prev)}</span>
          </Link>
          {isToday ? (
            <span aria-current="page" className={`${navSlot} bg-foreground text-background`}>
              Tonight
            </span>
          ) : today ? (
            <Link className={navSlot} href={nightHref(today.toString(), view)}>
              Tonight
            </Link>
          ) : (
            <span className={navSlot} aria-hidden="true" />
          )}
          <Link className={navSlot} href={nightHref(next.toString(), view)} aria-label={`Next night, ${long(next)}`}>
            <span className="sm:hidden">{tiny(next)} ›</span>
            <span className="max-sm:hidden">{short(next)} ›</span>
          </Link>
        </div>
        <Link className="ml-auto text-xs font-semibold uppercase tracking-[0.06em] underline underline-offset-4" href={`/#day-${day}`}>
          Back to calendar
        </Link>
      </nav>

      {/* An empty night is a dead end unless it points somewhere: name the nearest nights that do have shows. */}
      {nearby && (
        <section aria-labelledby="empty-night" className="mt-12 border-t-2 border-foreground pt-6">
          <h2 id="empty-night" className="text-xl font-semibold">
            {nearby.before || nearby.after ? "Nearby nights with shows" : "Nothing nearby either"}
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted-foreground">
            None of the venues we follow have listed a show {isToday ? "tonight" : "this night"} yet. Listings are
            checked daily.
          </p>
          {(nearby.before || nearby.after) && (
            <ul className="mt-6 grid gap-3 sm:max-w-xl sm:grid-cols-2">
              {[
                { label: "Before", n: nearby.before },
                { label: "After", n: nearby.after },
              ].map(({ label, n }) =>
                n ? (
                  <li key={label}>
                    <Link href={nightHref(n.date.toString(), view)} className="block border p-4 hover:border-foreground">
                      <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label}</span>
                      <span className="mt-1 block text-lg font-semibold">
                        {fmt(n.date, { weekday: "long" })}, {fmt(n.date, { month: "short", day: "numeric" })}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {n.count} {n.count === 1 ? "show" : "shows"}
                      </span>
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </section>
      )}

      {/* Flyers */}
      {flyers.length > 0 && (
        <section aria-labelledby="flyers" className="mt-12">
          <div className="flex items-baseline justify-between">
            <h2 id="flyers" className="text-xl font-semibold">
              Flyers
            </h2>
            {shows.length > flyers.length && (
              <p className="text-sm text-muted-foreground">
                <span className="sm:hidden">{Math.min(4, flyers.length)}</span>
                <span className="max-sm:hidden">{flyers.length}</span> of {shows.length} · all shows below
              </p>
            )}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 max-sm:[&>li:nth-child(n+5)]:hidden">
            {flyers.map((s) => (
              <li key={s.id}>
                <PosterTile show={s} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The list */}
      {shows.length > 0 && (
        <section aria-labelledby="all-shows" className="mt-14">
          <div className="flex flex-wrap items-center gap-3 border-b-2 border-foreground pb-2">
            <h2 id="all-shows" className="text-xl font-semibold">
              All shows
            </h2>
            <nav aria-label="Arrange shows" className="ml-auto flex border border-foreground text-xs font-semibold uppercase tracking-[0.06em]">
              {(["time", "venue"] as const).map((v) => (
                <Link
                  key={v}
                  href={nightHref(day, v)}
                  aria-current={view === v ? "page" : undefined}
                  className="px-3 py-1.5 aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                >
                  By {v}
                </Link>
              ))}
            </nav>
          </div>
          <div className="mt-2">{view === "venue" ? <VenueGroups shows={shows} /> : <TimeGroups groups={groupByTime(shows)} />}</div>
        </section>
      )}
    </article>
  );
}

// ---- empty nights -------------------------------------------------------------------

// How far either side of an empty night to look for one with shows. Two weeks covers the
// usual gaps (a dark Monday, a quiet holiday week) in one request.
const NEARBY_DAYS = 14;

type NearbyNight = { date: Temporal.PlainDate; count: number };

// The closest night before and after `date` that has at least one show, or null for a side
// with none inside NEARBY_DAYS. Real listings only: fake +30 venues fill every night, so a
// stress run never reaches an empty one.
async function nearestNights(date: Temporal.PlainDate): Promise<{ before: NearbyNight | null; after: NearbyNight | null }> {
  const { shows } = await getShows({
    start: date.subtract({ days: NEARBY_DAYS }).toString(),
    end: date.add({ days: NEARBY_DAYS }).toString(),
  });
  const counts = new Map<string, number>();
  for (const s of shows) counts.set(s.date, (counts.get(s.date) ?? 0) + 1);
  const dates = [...counts.keys()].map((d) => Temporal.PlainDate.from(d)).sort(Temporal.PlainDate.compare);
  const pick = (d: Temporal.PlainDate | undefined) => (d ? { date: d, count: counts.get(d.toString()) ?? 0 } : null);
  return {
    before: pick(dates.filter((d) => Temporal.PlainDate.compare(d, date) < 0).at(-1)),
    after: pick(dates.find((d) => Temporal.PlainDate.compare(d, date) > 0)),
  };
}
