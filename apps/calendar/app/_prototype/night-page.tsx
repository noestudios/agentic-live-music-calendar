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
import { padWithFakeVenues } from "./stress";
import { VenueMark } from "./venue-mark";

export type NightView = "time" | "venue";
const MAX_FLYERS = 8;

const fmt = (d: Temporal.PlainDate, opts: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", opts);
const short = (d: Temporal.PlainDate) => fmt(d, { weekday: "short", month: "short", day: "numeric" });

function nightHref(date: string, view: NightView) {
  return view === "venue" ? `/day/${date}?view=venue` : `/day/${date}`;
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
                return (
                  <li key={show.id} className="grid grid-cols-[4.75rem_1fr] gap-x-3 py-1.5 sm:grid-cols-[5.5rem_1fr]">
                    <span className={`pt-0.5 text-sm tabular-nums ${time ? "" : "text-muted-foreground"}`}>
                      {time ?? "Time TBA"}
                    </span>
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="font-semibold leading-snug">
                        {lineup.map((e, i) => (
                          <span key={e.artist.id}>
                            {i > 0 && <span className="font-normal text-muted-foreground"> · </span>}
                            <Link className="hover:underline" href={`/artist/${e.artist.id}`}>
                              {e.artist.name}
                            </Link>
                          </span>
                        ))}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {admission && <>{admission} · </>}
                        <Link className="relative underline hover:text-foreground" href={`/show/${show.id}`}>
                          Details<span className="sr-only"> for {lineup.map((e) => e.artist.name).join(", ")}</span>
                        </Link>
                      </p>
                    </div>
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

export async function NightPage({ day, view, stress }: { day: string; view: NightView; stress: boolean }) {
  const [{ shows: realShows }, metro] = await Promise.all([getShows({ start: day, end: day }), getMetroOrNull()]);
  const shows = (stress ? padWithFakeVenues(realShows, day, day) : realShows).sort(
    (a, b) => nightSortKey(a.start_time) - nightSortKey(b.start_time) || a.venue.name.localeCompare(b.venue.name, "en-US"),
  );

  const date = Temporal.PlainDate.from(day);
  const today = metro ? metroTodayOrNull(metro.timezone) : null;
  const isToday = today !== null && Temporal.PlainDate.compare(date, today) === 0;
  const isPast = today !== null && Temporal.PlainDate.compare(date, today) < 0;
  const prev = date.subtract({ days: 1 });
  const next = date.add({ days: 1 });
  const venueCount = new Set(shows.map((s) => s.venue.id)).size;

  // Flyers: real posters first, then the earliest shows, capped so the list
  // below stays reachable on a phone.
  const flyers = [...shows]
    .sort((a, b) => Number(Boolean(b.image_url)) - Number(Boolean(a.image_url)))
    .slice(0, MAX_FLYERS);

  const pill = "inline-flex min-h-9 items-center border border-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background";

  return (
    <article>
      {/* Header */}
      {/* Red only when it means "now": the one deliberate color in the chrome. */}
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {isToday ? <span className={ACCENT_TEXT}>Tonight</span> : isPast ? "Past night" : "Night of"}
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-[-0.01em] sm:text-4xl">
        {fmt(date, { weekday: "long" })}, {fmt(date, { month: "long", day: "numeric" })}
        {today && date.year !== today.year && <span className="font-normal text-muted-foreground">, {date.year}</span>}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {shows.length === 0 ? (
          "Nothing listed"
        ) : (
          <>
            <span className="font-semibold text-foreground">
              {shows.length} {shows.length === 1 ? "show" : "shows"}
            </span>{" "}
            at {venueCount} {venueCount === 1 ? "venue" : "venues"}
          </>
        )}
      </p>

      <nav aria-label="Other nights" className="mt-6 flex flex-wrap items-center gap-2">
        <Link className={pill} href={nightHref(prev.toString(), view)}>
          ‹ {short(prev)}
        </Link>
        {!isToday && today && (
          <Link className={`${pill} bg-foreground text-background hover:opacity-90`} href={nightHref(today.toString(), view)}>
            Tonight
          </Link>
        )}
        <Link className={pill} href={nightHref(next.toString(), view)}>
          {short(next)} ›
        </Link>
        <Link className="ml-auto text-xs font-semibold uppercase tracking-[0.06em] underline underline-offset-4" href={`/#day-${day}`}>
          Back to calendar
        </Link>
      </nav>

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
