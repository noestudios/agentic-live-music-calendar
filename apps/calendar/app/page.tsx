import { Suspense } from "react";
import { CalendarResults } from "@/app/_components/calendar-results";
import { CalendarSkeleton } from "@/app/_components/calendar-skeleton";
import { FilterHeader } from "@/app/_components/filter-header";
import { getArtists, getCalendarMonths, getShows, getVenues } from "@/lib/api";
import { monthOptions } from "@/lib/calendar";
import { formatDayHeading, metroTodayOrNull } from "@/lib/dates";
import { getMetroOrNull } from "@/lib/metro";
import { parseCalendarFilters, toShowsQuery, type CalendarFilters } from "@/lib/params";
import { readLayoutChoice, type LayoutChoice } from "@/app/_prototype/layout-choice";
import { LayoutSwitcher } from "@/app/_prototype/layout-switcher";
import { FilterBar } from "@/app/_prototype/filter-bar";
import { stressedCalendar } from "@/app/_prototype/stress";
import { artistFacet, venueFacet } from "@/app/_prototype/facets";

// The home calendar (B3): filters parsed from the URL, the matching shows
// from the API, laid out as dates -> venue columns -> show blocks.
//
// DYNAMIC, and that's correct. Reading `searchParams` is a request-time
// API, so this page renders per request by definition (Next docs,
// page.md) — don't "fix" that with `export const dynamic = ...`. (Every
// other route is dynamic too, for a different reason: the root layout
// fetches the metro with `no-store`. That's the accepted cost of B2's
// decision B2-D1, no persistent caching yet.)
export default async function Home({ searchParams }: PageProps<"/">) {
  // The URL is the filter state (arch-initial.md §4). `searchParams` is a
  // Promise in Next 16, like `params`. parseCalendarFilters never throws:
  // junk in the URL is ignored, so `/?venue=abc` is just the calendar.
  const params = await searchParams;
  const filters = parseCalendarFilters(params);
  // PROTOTYPE: which layout variant to draw, and whether to add fake venues (app/_prototype).
  const choice = await readLayoutChoice(params);

  return (
    <section>
      {choice.layout === "agenda2" ? (
        // PROTOTYPE B2: a heavier title. The metro moved to the site header (app/layout.tsx).
        <h1 className="text-3xl font-semibold tracking-[-0.01em] sm:text-4xl">Live music</h1>
      ) : (
        <h1 className="text-2xl font-semibold tracking-tight">Live music</h1>
      )}

      {/* WHY THE <Suspense> IS HERE and not a root `loading.tsx` (plan B3-D4).
          Everything that needs the API — the shows, the filter options, the
          month list — is below this boundary, so the header, footer and
          this heading stream first and a skeleton stands in meanwhile; and
          if the API is down the shell still renders and `error.tsx` takes
          over this region after hydration. A root `loading.tsx` would do
          the same for EVERY page, but once a response streams, `notFound()`
          can no longer set HTTP 404 (Next docs, not-found.md): every bad
          `/venue/abc` would become a soft 404 (a 200). This page never
          calls `notFound()`, so the boundary costs nothing here.
          Consequence, accepted: with the API down `/` answers 200 with the
          shell, where the detail pages still answer B2's bare 500.

          No `key` on the boundary: on a filter change the navigation
          transition keeps the current calendar on screen (the header shows
          "Updating…") instead of flashing this skeleton. */}
      <Suspense fallback={<CalendarSkeleton />}>
        <CalendarBody filters={filters} choice={choice} />
      </Suspense>
      <LayoutSwitcher layout={choice.layout} stress={choice.stress} />
    </section>
  );
}

// Everything that waits on the API. Five independent requests, run
// together rather than one after another. `getMetroOrNull` is the same
// call the layout's footer makes, shared through React's `cache()`.
async function CalendarBody({ filters, choice }: { filters: CalendarFilters; choice: LayoutChoice }) {
  const [{ start, end, shows: realShows }, { venues }, { artists }, { months }, metro] = await Promise.all([
    getShows(toShowsQuery(filters)),
    getVenues(),
    getArtists(),
    getCalendarMonths(),
    getMetroOrNull(),
  ]);

  // PROTOTYPE B2: progressive filtering (app/_prototype/facets.ts). Each picker
  // counts the shows that match every OTHER filter, so it needs the show list
  // without its own filter. With nothing picked in a picker, that is just the
  // main response; otherwise one extra request.
  //
  // With +30 on, the fake venues and artists take part in the filters too, so
  // the filtering happens on the padded list instead of in the API
  // (stressedCalendar in app/_prototype/stress.ts), from the window's shows
  // with no venue or artist filter.
  const narrowed = filters.venueIds.length > 0 || filters.artistIds.length > 0;
  const stressed = choice.stress
    ? stressedCalendar({
        base: narrowed ? (await getShows(toShowsQuery({ ...filters, venueIds: [], artistIds: [] }))).shows : realShows,
        start,
        end,
        venueIds: filters.venueIds,
        artistIds: filters.artistIds,
        venues,
        artists,
      })
    : null;
  const shows = stressed?.shows ?? realShows;
  const venueCount = new Set(shows.map((s) => s.venue.id)).size;

  const [forVenues, forArtists] = stressed
    ? [stressed.forVenues, stressed.forArtists]
    : choice.layout === "agenda2"
      ? await Promise.all([
          filters.venueIds.length > 0 ? getShows(toShowsQuery({ ...filters, venueIds: [] })).then((r) => r.shows) : realShows,
          filters.artistIds.length > 0 ? getShows(toShowsQuery({ ...filters, artistIds: [] })).then((r) => r.shows) : realShows,
        ])
      : [realShows, realShows];

  // "Today" is the metro's date, not the server's (lib/dates.ts, B3-K1).
  // With no metro, or a timezone we can't use, no row is marked — better
  // than guessing a zone.
  const today = (metro && metroTodayOrNull(metro.timezone)?.toString()) ?? null;

  return (
    <>
      {choice.layout === "agenda2" ? (
        <>
          <FilterBar
            filters={filters}
            venues={venueFacet(forVenues, stressed?.venues ?? venues, filters.venueIds)}
            artists={artistFacet(forArtists, stressed?.artists ?? artists, filters.artistIds)}
            months={monthOptions(months, filters.month)}
          />
          {/* PROTOTYPE B2: the range plus what's in it, as one summary line. */}
          <p className="mt-3 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {formatDayHeading(start)} – {formatDayHeading(end)}
            </span>
            {" · "}
            {shows.length} {shows.length === 1 ? "show" : "shows"} at {venueCount} {venueCount === 1 ? "venue" : "venues"}
          </p>
        </>
      ) : (
        <>
          <FilterHeader
            filters={filters}
            venues={venues}
            artists={artists}
            months={monthOptions(months, filters.month)}
          />

          {/* The range the SERVER says it served, not one computed here: "the
              next four weeks" is a question about the metro's clock, not the
              browser's (api-contract.md §3, "the server owns now"). With the
              sample-data API this is a pinned 2026-09-28 to 2026-10-25
              whatever today is; the real endpoint reads the metro's local
              date. Not a bug to chase. */}
          <p className="mt-3 text-sm text-muted-foreground">
            Showing {formatDayHeading(start)} – {formatDayHeading(end)}
          </p>
        </>
      )}

      {/* The calendar, or one of two empty-state messages. Its own synchronous
          component so it can be tested (B5-D1); this async body only fetches. */}
      <CalendarResults start={start} end={end} shows={shows} today={today} filters={filters} layout={choice.layout} />
    </>
  );
}
