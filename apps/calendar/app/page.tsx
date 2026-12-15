import Link from "next/link";
import { Suspense } from "react";
import { CalendarResults } from "@/app/_components/calendar-results";
import { CalendarSkeleton } from "@/app/_components/calendar-skeleton";
import { FilterHeader } from "@/app/_components/filter-header";
import { getArtists, getCalendarMonths, getShows, getVenues } from "@/lib/api";
import { monthOptions } from "@/lib/calendar";
import { formatDayHeading, metroTodayOrNull } from "@/lib/dates";
import { getMetroOrNull } from "@/lib/metro";
import { parseCalendarFilters, parseFromParam, toShowsQuery, type CalendarFilters } from "@/lib/params";
import { readLayoutChoice, type LayoutChoice } from "@/app/_prototype/layout-choice";
import { LayoutSwitcher } from "@/app/_prototype/layout-switcher";
import { FilterBar } from "@/app/_prototype/filter-bar";
import { stressedCalendar } from "@/app/_prototype/stress";
import { artistFacet, venueFacet } from "@/app/_prototype/facets";
import { calendarHref, MoreDates } from "@/app/_prototype/more-dates";
import { Headline } from "@/app/_prototype/headline";
import type { ProtoState } from "@/app/_prototype/proto-href";
import { filterByScene, isUntagged, parseScenes, sceneFacet, sceneLabel, sceneMatch } from "@/app/_prototype/scenes";
import { filterByKind, kindFacet, notMusicSummary, parseKinds } from "@/app/_prototype/kinds";
import { readExpand, type Expand } from "@/app/_prototype/expand";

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
  // PROTOTYPE B2: `?from=` moves the window, as on the venue page (more-dates.tsx). A month
  // takes precedence (it is the older, documented key), so `from` only applies without one.
  const from = choice.layout === "agenda2" && filters.month === null ? parseFromParam(params.from) : null;
  // PROTOTYPE B2: the scene filter (scenes.ts), and whether untagged shows are included in it.
  const scenes = choice.layout === "agenda2" ? parseScenes(params.scene) : [];
  // PROTOTYPE B2: the kind filter (kinds.ts): music, open mics, comedy, karaoke.
  const kinds = choice.layout === "agenda2" ? parseKinds(params.kind) : [];
  const state: ProtoState = { from, kinds, scenes, untagged: params.untagged === "1" };

  return (
    <section>
      {/* PROTOTYPE B2: the <h1> is a live headline instead (headline.tsx), drawn with the data below. */}
      {choice.layout !== "agenda2" && <h1 className="text-2xl font-semibold tracking-tight">Live music</h1>}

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
        <CalendarBody filters={filters} choice={choice} state={state} expand={readExpand(params)} />
      </Suspense>
      <LayoutSwitcher layout={choice.layout} scale={choice.scale} />
    </section>
  );
}

// Everything that waits on the API. Five independent requests, run
// together rather than one after another. `getMetroOrNull` is the same
// call the layout's footer makes, shared through React's `cache()`.
async function CalendarBody({ filters, choice, state, expand }: { filters: CalendarFilters; choice: LayoutChoice; state: ProtoState; expand: Expand }) {
  const { from } = state;
  const scenes = parseScenes(state.scenes);
  const kinds = parseKinds(state.kinds);
  // With `from`, the API is sent only a start and fills the end (api-contract.md, "Open-ended ranges").
  const query = (f: CalendarFilters) => (from ? { ...toShowsQuery(f), start: from } : toShowsQuery(f));
  const [{ start, end, shows: realShows }, { venues }, { artists }, { months }, metro] = await Promise.all([
    getShows(query(filters)),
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
        base: narrowed ? (await getShows(query({ ...filters, venueIds: [], artistIds: [] }))).shows : realShows,
        start,
        end,
        venueIds: filters.venueIds,
        artistIds: filters.artistIds,
        venues,
        artists,
        big: choice.scale === 200,
      })
    : null;
  // PROTOTYPE B2: the scene filter runs last, on whatever the venue and artist filters left
  // (AND across pickers). Its own picker counts against the list before it (facets.ts's rule).
  // Each matching show carries the reason it matched, for its row ("via Dust Signals").
  //
  // The kind filter (kinds.ts) sits beside it and follows the same rule: `beforeKinds` has
  // every filter but the two of them, each picker counts against the list WITHOUT its own
  // filter, and the list that is drawn has both.
  const beforeKinds = stressed?.shows ?? realShows;
  const beforeScenes = filterByKind(beforeKinds, kinds);
  const forKinds = filterByScene(beforeKinds, scenes, state.untagged);
  const shows = filterByScene(beforeScenes, scenes, state.untagged).map((s) => {
    const m = sceneMatch(s, scenes);
    return m ? { ...s, protoMatch: `${sceneLabel(m.slug)} · via ${m.via}` } : s;
  });
  const hiddenUntagged = scenes.length > 0 && !state.untagged ? beforeScenes.filter(isUntagged).length : 0;
  const includedUntagged = scenes.length > 0 && state.untagged ? beforeScenes.filter(isUntagged).length : 0;
  const venueCount = new Set(shows.map((s) => s.venue.id)).size;

  const [forVenuesAll, forArtistsAll] = stressed
    ? [stressed.forVenues, stressed.forArtists]
    : choice.layout === "agenda2"
      ? await Promise.all([
          filters.venueIds.length > 0 ? getShows(query({ ...filters, venueIds: [] })).then((r) => r.shows) : realShows,
          filters.artistIds.length > 0 ? getShows(query({ ...filters, artistIds: [] })).then((r) => r.shows) : realShows,
        ])
      : [realShows, realShows];
  const forVenues = filterByScene(filterByKind(forVenuesAll, kinds), scenes, state.untagged);
  const forArtists = filterByScene(filterByKind(forArtistsAll, kinds), scenes, state.untagged);
  // "As long as we know they aren't music" (Ari, December 11, 2026): the summary line says
  // how much of the list is something else.
  const notMusic = notMusicSummary(shows);

  // "Today" is the metro's date, not the server's (lib/dates.ts, B3-K1).
  // With no metro, or a timezone we can't use, no row is marked — better
  // than guessing a zone.
  const today = (metro && metroTodayOrNull(metro.timezone)?.toString()) ?? null;

  return (
    <>
      {choice.layout === "agenda2" ? (
        <>
          <Headline
            shows={shows}
            start={start}
            end={end}
            today={today}
            filters={filters}
            from={from}
            sceneLabels={scenes.map(sceneLabel)}
            venueName={(id) => (stressed?.venues ?? venues).find((v) => v.id === id)?.name}
            artistName={(id) => (stressed?.artists ?? artists).find((a) => a.id === id)?.name}
          />
          <FilterBar
            filters={filters}
            venues={venueFacet(forVenues, stressed?.venues ?? venues, filters.venueIds)}
            artists={artistFacet(forArtists, stressed?.artists ?? artists, filters.artistIds)}
            kinds={kindFacet(forKinds, kinds)}
            scenes={sceneFacet(beforeScenes, scenes)}
            state={state}
          />
          {/* PROTOTYPE B2: the range plus what's in it, as one summary line. */}
          <p className="mt-3 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {formatDayHeading(start)} – {formatDayHeading(end)}
            </span>
            {" · "}
            {shows.length} {shows.length === 1 ? "show" : "shows"} at {venueCount} {venueCount === 1 ? "venue" : "venues"}
            {notMusic && <>, including {notMusic}</>}
            {/* Away from the default window, the way back is at the top as well as in More dates. */}
            {(from || filters.month) && (
              <>
                {" · "}
                <Link className="font-semibold text-foreground underline underline-offset-4" href={calendarHref(filters, state)}>
                  Back to upcoming
                </Link>
              </>
            )}
            {/* Coverage, said plainly: scene tags are incomplete, so hiding untagged shows is a
                choice the reader can see and undo, not a silent gap in the calendar. */}
            {hiddenUntagged > 0 && (
              <>
                {" · "}
                {hiddenUntagged} untagged {hiddenUntagged === 1 ? "show" : "shows"} hidden{" "}
                <Link className="font-semibold text-foreground underline underline-offset-4" href={calendarHref(filters, { ...state, untagged: true }, { from: from ?? undefined, month: filters.month ?? undefined })}>
                  Include them
                </Link>
              </>
            )}
            {includedUntagged > 0 && (
              <>
                {" · "}
                including {includedUntagged} untagged{" "}
                <Link className="font-semibold text-foreground underline underline-offset-4" href={calendarHref(filters, { ...state, untagged: false }, { from: from ?? undefined, month: filters.month ?? undefined })}>
                  Hide them
                </Link>
              </>
            )}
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
      <CalendarResults start={start} end={end} shows={shows} today={today} filters={filters} layout={choice.layout} expand={expand} />
      {choice.layout === "agenda2" && (
        <MoreDates filters={filters} start={start} end={end} isDefault={!from && !filters.month} months={months} today={today} state={state} />
      )}
    </>
  );
}
