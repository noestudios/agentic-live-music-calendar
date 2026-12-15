/**
 * PROTOTYPE · Variant B2: "Agenda+". B's one-row-per-show model with a
 * deliberate visual hierarchy:
 *
 *   1. Day strip (sticky): every date in the window, with a show count, as
 *      in-page jump links. Solves "unwieldy at 30 venues" by making any day one
 *      tap away, without hiding anything sideways.
 *   2. Date band (sticky, full width, inverted): the anchor while scrolling.
 *      Today gets the accent color.
 *   3. Venue first, A to Z (venue-order.ts): each venue is named once, with its shows for
 *      the night under it, so a venue with an early and a late show reads as one place with
 *      two shows. This is the order of crawlspace's daily list, which Ari pointed to
 *      (December 15, 2026). The first version grouped rows under a time gutter; most
 *      listings state no time, so the time is a detail inside the row, printed only when
 *      the venue gave one. The night page still offers a by-time view.
 *   4. One link per show: the row goes to the show page, which links on to the venue and
 *      the artists. Artists (largest, bold) → price (muted), and a small square poster
 *      where the show has one (poster-thumb.tsx).
 *
 * On a phone each day is folded to its band (date and show count) and today is open
 * (day-fold.tsx). A busy night lists its first venues; "All N venues" lists that one night
 * in full without leaving the calendar (expand.ts).
 *
 * Colors: the app's theme is pure grayscale. One placeholder accent is used
 * here (ACCENT_*) and nowhere else, so trying a brand color is a one-line
 * change. Contrast: white on oklch(0.5 0.19 25) is about 5:1 (AA for text).
 */
import Link from "next/link";
import { Temporal } from "@js-temporal/polyfill";
import { formatShowTime, nightSortKey } from "@/lib/dates";
import type { CalendarRow, VenueColumn } from "@/lib/calendar";
import { formatAdmission, orderedLineup } from "@/lib/show-format";
import type { ShowSummary } from "@/lib/types";
import { DayFold, openDay } from "./day-fold";
import { DayStripSync } from "./day-strip-sync";
import { OpenOnJump } from "./open-on-jump";
import { showHeading } from "./kinds";
import { PosterThumb } from "./poster-thumb";
import type { Expand } from "./expand";
import { VenueMark } from "./venue-mark";

export const ACCENT_BG = "bg-[oklch(0.5_0.19_25)]";
export const ACCENT_TEXT = "text-[oklch(0.5_0.19_25)]";
// Venues listed for a night before "All N venues".
const VISIBLE_VENUES = 8;
// The day strip's height; the date band sticks just below it, and jump
// targets scroll to just below both (so the band is never hidden: WCAG 2.4.11).
const STRIP_H = "h-16";
const BAND_TOP = "top-16";

const dayId = (date: string) => `day-${date}`;

export function parts(date: string) {
  const d = Temporal.PlainDate.from(date);
  return {
    weekday: d.toLocaleString("en-US", { weekday: "short" }),
    weekdayLong: d.toLocaleString("en-US", { weekday: "long" }),
    month: d.toLocaleString("en-US", { month: "short" }),
    day: d.day,
    isWeekend: d.dayOfWeek >= 5 && d.dayOfWeek <= 6,
  };
}

// ---- the sticky day strip ---------------------------------------------------

function DayStrip({ rows }: { rows: CalendarRow[] }) {
  return (
    <nav aria-label="Jump to a date" className="h-full">
      <ol className="flex h-full items-center gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rows.map((row) => {
          const p = parts(row.date);
          const count = row.venues.reduce((n, c) => n + c.shows.length, 0);
          return (
            <li key={row.date} className="shrink-0">
              <a
                href={`#${dayId(row.date)}`}
                data-chip={row.date}
                className={`relative flex w-11 flex-col items-center py-1 leading-tight ring-foreground ring-inset hover:bg-muted data-active:ring-2 ${
                  row.isToday ? `${ACCENT_BG} text-white` : ""
                } ${count === 0 && !row.isToday ? "text-muted-foreground" : ""}`}
              >
                <span className="text-[11px] uppercase tracking-wide">{p.weekday}</span>
                <span className={`text-base font-semibold`}>{p.day}</span>
                <span className="text-[10px] tabular-nums">
                  {count > 0 ? count : "–"}
                  <span className="sr-only"> {count === 1 ? "show" : "shows"}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ---- one day ------------------------------------------------------------------

export type TimeGroup = { label: string; shows: ShowSummary[] };

export function groupByTime(shows: ShowSummary[]): TimeGroup[] {
  const groups: TimeGroup[] = [];
  for (const show of shows) {
    const label = formatShowTime(show.date, show.start_time) ?? "Time TBA";
    const last = groups.at(-1);
    if (last && last.label === label) last.shows.push(show);
    else groups.push({ label, shows: [show] });
  }
  return groups;
}

// ONE LINK PER SHOW (prototype). The whole row goes to the show page, which links on to the
// venue and each artist. Before this, a row carried a link per artist, one for the venue and a
// small "Details": up to five targets stacked in ~50px on a phone, and the biggest text (the
// artist) led away from the show. This departs from CAL-5 ("a venue or artist name links to
// that entity's page", requirements-master.md); that wording is Ari's to keep or change.
//
// The link's accessible name is its visible text, read in order: the artists (with a hidden
// comma between them, since the visible " · " is decorative), the venue, the price, and then
// the start time, which is shown in the row's time column outside the link and would
// otherwise be lost to someone tabbing from show to show. The venue
// mark and the trailing chevron are aria-hidden. `relative` keeps the sr-only commas from
// widening the page (docs/dev/notes.md).
//
// Options for the venue, artist and show pages (detail-pages.tsx): `withTime` prints the time
// at the start of the second line, for lists grouped by date rather than by time (then it is
// read there, in order, instead of at the end); `withVenue={false}` drops the venue on a venue's
// own page, where it would repeat the title on every row. `withTime="stated"` prints the time
// only when the listing has one, and says nothing otherwise: in a list where most shows have
// no time, "Time TBA" on two rows in three is noise. `withPoster` adds the small poster. It is
// a button of its own (it opens the poster), so it sits beside the row's link, not inside it.
export function ShowRow({
  show,
  withTime = false,
  withVenue = true,
  withPoster = false,
}: {
  show: ShowSummary;
  withTime?: boolean | "stated";
  /** "hidden": not printed (a heading above already names the venue) but still read out. */
  withVenue?: boolean | "hidden";
  withPoster?: boolean;
}) {
  const admission = formatAdmission(show);
  const lineup = orderedLineup(show.lineup);
  const time = formatShowTime(show.date, show.start_time) ?? "time to be announced";
  const visibleTime = formatShowTime(show.date, show.start_time) ?? "Time TBA";
  const showTime = withTime === "stated" ? show.start_time != null : withTime;
  // With a scene picked, page.tsx tags each show with why it matched (scenes.ts).
  const match = (show as ShowSummary & { protoMatch?: string }).protoMatch;
  // What the big line says (kinds.ts): the artists, or the night's own name when it has one
  // ("Soul Night", "Open Mic"), with the kind as a tag when it is not music. A night with a
  // name and no artist says so, so the row never reads as a listing with something missing.
  const { heading, hosts, tag, noActs } = showHeading(show, lineup.map((e) => e.artist.name));
  return (
    <li className="flex min-w-0 items-start gap-3">
      <Link
        href={`/show/${show.id}`}
        className="group relative -mx-2 flex min-w-0 flex-1 items-start gap-3 px-2 py-3 [overflow-wrap:anywhere] hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-foreground"
      >
        <span className="min-w-0 flex-1">
          {tag && (
            <span className="mb-1 inline-block border border-foreground/50 px-1.5 text-[11px] font-semibold uppercase leading-5 tracking-[0.06em]">
              {tag}
              <span className="sr-only">: </span>
            </span>
          )}
          <span className="block text-base font-semibold leading-snug underline-offset-4 group-hover:underline">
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
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm">
            {showTime && (
              <span className="tabular-nums">
                <span className="sr-only">, </span>
                {visibleTime}
              </span>
            )}
            {withVenue === "hidden" && <span className="sr-only">, {show.venue.name}</span>}
            {withVenue === true && (
              <>
                {showTime && <span aria-hidden="true" className="text-muted-foreground">·</span>}
                <VenueMark venue={show.venue} />
                <span className="sr-only">, </span>
                <span className="text-foreground/80">{show.venue.name}</span>
              </>
            )}
            {admission && (
              <span className="text-muted-foreground">
                {(showTime || withVenue === true) && <span aria-hidden="true">· </span>}
                <span className="sr-only">, </span>
                {admission}
              </span>
            )}
            {!showTime && <span className="sr-only">, {time}</span>}
          </span>
          {match && (
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              <span className="sr-only">, matched </span>
              {match}
            </span>
          )}
        </span>
        <span aria-hidden="true" className="self-center text-lg leading-none text-muted-foreground group-hover:text-foreground">
          ›
        </span>
      </Link>
      {withPoster && <PosterThumb show={show} className="my-3 size-14" />}
    </li>
  );
}

export function TimeGroups({ groups }: { groups: TimeGroup[] }) {
  return (
    <ol>
      {groups.map((g) => (
        <li key={g.label} className="grid grid-cols-[4.75rem_1fr] gap-x-3 border-t border-border/60 first:border-t-0 sm:grid-cols-[6rem_1fr]">
          <p className={`pt-3.5 text-sm tabular-nums ${g.label === "Time TBA" ? "text-muted-foreground" : ""}`}>
            {g.label}
          </p>
          <ul className="divide-y divide-border/40">
            {g.shows.map((s) => (
              <ShowRow key={s.id} show={s} />
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

// One venue's night: its name once, then a row per show, the earlier one first. The name is a
// heading and not a link, so the only thing to press in a night's list is a show.
export function VenueGroup({ column }: { column: VenueColumn }) {
  const shows = [...column.shows].sort((a, b) => nightSortKey(a.start_time) - nightSortKey(b.start_time));
  return (
    <li className="grid gap-x-4 border-t border-border/60 first:border-t-0 sm:grid-cols-[12rem_1fr]">
      <h3 className="flex items-center gap-2 pt-3 text-sm font-semibold sm:items-start sm:pt-4">
        <VenueMark venue={column.venue} />
        <span className="min-w-0 [overflow-wrap:anywhere]">{column.venue.name}</span>
        {shows.length > 1 && (
          <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground sm:hidden">{shows.length} shows</span>
        )}
      </h3>
      <ul className="divide-y divide-border/40">
        {shows.map((s) => (
          <ShowRow key={s.id} show={s} withTime="stated" withVenue="hidden" withPoster />
        ))}
      </ul>
    </li>
  );
}

const count = (venues: VenueColumn[]) => venues.reduce((n, c) => n + c.shows.length, 0);
const BUTTON = "mt-3 inline-flex min-h-9 items-center border border-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background";

function Day({ row, open, expand }: { row: CalendarRow; open: boolean; expand: Expand }) {
  const p = parts(row.date);
  const total = count(row.venues);
  // The night listed in full (expand.ts), or its first venues.
  const full = expand.date === row.date;
  const venues = full ? row.venues : row.venues.slice(0, VISIBLE_VENUES);
  const more = row.venues.length - venues.length;

  return (
    <li id={dayId(row.date)} data-day={row.date} aria-current={row.isToday ? "date" : undefined} className="scroll-mt-16">
      {/* The band is the day's heading and, on a phone, the control that opens the day. It
          holds no link (a heading that navigates is easy to hit while scrolling, and a link
          cannot sit inside a <summary>); the night page is reached through "Open night" below. */}
      <DayFold
        open={open || full}
        summaryClassName={`sticky ${BAND_TOP} z-20 -mx-4 px-4 py-3 ${row.isToday ? `${ACCENT_BG} text-white` : "bg-foreground text-background"}`}
        summary={
          <>
            <h2 className="flex items-baseline gap-2 whitespace-nowrap">
              {/* Short weekday on phones, so the band stays one line. */}
              <span className="text-lg font-semibold">
                <span className="sm:hidden">{p.weekday}</span>
                <span className="max-sm:hidden">{p.weekdayLong}</span>
              </span>
              <span className="text-lg font-normal opacity-80">
                {p.month} {p.day}
              </span>
              {row.isToday && <span className="self-center bg-white/20 px-1.5 text-xs font-semibold uppercase tracking-wide">Today</span>}
            </h2>
            <span className="ml-auto text-sm tabular-nums opacity-80">
              {total} {total === 1 ? "show" : "shows"}
            </span>
          </>
        }
      >
        <div className="pb-8 pt-1">
          {total === 0 && <p className="py-3 text-sm text-muted-foreground">Nothing listed today.</p>}
          {total > 0 && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
              <span>
                {row.venues.length} {row.venues.length === 1 ? "venue" : "venues"}, A to Z
              </span>
              <Link
                href={`/day/${row.date}`}
                className="relative ml-auto inline-flex min-h-7 shrink-0 items-center border border-foreground px-2.5 font-semibold uppercase tracking-[0.06em] text-foreground hover:bg-foreground hover:text-background"
              >
                Open night ›<span className="sr-only">: {p.weekdayLong}, {p.month} {p.day}</span>
              </Link>
            </p>
          )}
          <ol>
            {venues.map((c) => (
              <VenueGroup key={c.venue.id} column={c} />
            ))}
          </ol>
          {/* The rest of a busy night is listed here, on the calendar, when asked for: the link
              reloads this page with that one night in full (expand.ts). The first version hid
              the rest behind a <details>, which sent every night in full (15 MB for a big
              metro); the second sent the reader away to the night's own page. */}
          {more > 0 && (
            <Link href={expand.href(row.date)} className={BUTTON}>
              All {row.venues.length} venues on {p.weekdayLong} ({total - count(venues)} more shows)
            </Link>
          )}
          {full && row.venues.length > VISIBLE_VENUES && (
            <Link href={expand.href(null)} className={BUTTON}>
              Show fewer
            </Link>
          )}
        </div>
      </DayFold>
    </li>
  );
}

// ---- runs of empty days -------------------------------------------------------

function EmptyRun({ rows }: { rows: CalendarRow[] }) {
  const a = parts(rows[0]!.date);
  const b = parts(rows.at(-1)!.date);
  const label =
    rows.length === 1
      ? `${a.weekday}, ${a.month} ${a.day}`
      : `${a.weekday} ${a.month} ${a.day} – ${b.weekday} ${b.month === a.month ? "" : `${b.month} `}${b.day}`;
  return (
    <li className="scroll-mt-16 border-y border-dashed py-2 text-sm text-muted-foreground">
      {/* Every empty date keeps an anchor, so the day strip can jump to it. */}
      {rows.map((r) => (
        <span key={r.date} id={dayId(r.date)} data-day={r.date} className="block scroll-mt-16" />
      ))}
      <span className="text-foreground">{label}</span> · Nothing listed
    </li>
  );
}

function Segments({ rows, open, expand }: { rows: CalendarRow[]; open: string | null; expand: Expand }) {
  // Split into days with shows and runs of consecutive empty days.
  const segments: (CalendarRow | CalendarRow[])[] = [];
  for (const row of rows) {
    if (row.venues.length > 0 || row.isToday) segments.push(row);
    else if (Array.isArray(segments.at(-1))) (segments.at(-1) as CalendarRow[]).push(row);
    else segments.push([row]);
  }
  return segments.map((s) =>
    Array.isArray(s) ? <EmptyRun key={s[0]!.date} rows={s} /> : <Day key={s.date} row={s} open={s.date === open} expand={expand} />,
  );
}

// ---- quick jumps ---------------------------------------------------------------------

// "Tonight?" and "This weekend?" are the questions people bring to a gig calendar, so they
// get a button each. Both are only anchors into the list (nothing is filtered or fetched).
// Shown only when the window includes today. "This weekend" is the first Friday, Saturday or
// Sunday from today on: on a Saturday that is today, on a Monday it is Friday.
function quickJumps(rows: CalendarRow[]): { tonight: string | null; weekend: string | null } {
  const today = rows.find((r) => r.isToday);
  if (!today) return { tonight: null, weekend: null };
  const weekend = rows.find((r) => r.date >= today.date && Temporal.PlainDate.from(r.date).dayOfWeek >= 5);
  return { tonight: today.date, weekend: weekend?.date ?? null };
}

function QuickJumps({ tonight, weekend }: { tonight: string | null; weekend: string | null }) {
  const jump =
    "flex h-6 items-center justify-center border border-foreground px-2 text-[11px] font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background";
  return (
    <nav aria-label="Quick jumps" className="flex shrink-0 flex-col gap-1 border-r pr-2">
      {tonight && (
        <a className={jump} href={`#${dayId(tonight)}`}>
          Tonight
        </a>
      )}
      {weekend && weekend !== tonight && (
        <a className={jump} href={`#${dayId(weekend)}`}>
          Weekend
        </a>
      )}
    </nav>
  );
}

export function AgendaPlus({ rows, expand }: { rows: CalendarRow[]; expand: Expand }) {
  // The view opens on today. Days before it (a month view, or the sample
  // data's frozen clocks; in production the default window starts today)
  // fold into one "Earlier" disclosure above today, and the strip starts at
  // today, so the first thing under the filters is tonight.
  const todayIndex = rows.findIndex((r) => r.isToday);
  const earlier = todayIndex > 0 ? rows.slice(0, todayIndex) : [];
  const upcoming = todayIndex > 0 ? rows.slice(todayIndex) : rows;
  const earlierShows = earlier.reduce((n, r) => n + r.venues.reduce((m, c) => m + c.shows.length, 0), 0);
  const a = earlier[0] && parts(earlier[0].date);
  const b = earlier.at(-1) && parts(earlier.at(-1)!.date);
  const jumps = quickJumps(upcoming);

  return (
    <div className="mt-6">
      {/* Jumping to a folded day opens it (phones). */}
      <OpenOnJump />
      {/* The strip and its two quick jumps share one sticky bar. The jumps sit OUTSIDE
          DayStripSync, so its edge fades and week arrows don't cover them, and they stay put
          while the dates scroll. */}
      <div className={`sticky top-0 z-30 -mx-4 flex ${STRIP_H} items-center gap-2 border-b bg-background/95 px-4 backdrop-blur`}>
        {(jumps.tonight || jumps.weekend) && <QuickJumps {...jumps} />}
        <div className="h-full min-w-0 flex-1">
          <DayStripSync>
            <DayStrip rows={upcoming} />
          </DayStripSync>
        </div>
      </div>
      {earlier.length > 0 && a && b && (
        <details className="group mt-3 border">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-3 text-sm">
            <span aria-hidden="true" className="transition-transform group-open:rotate-90">›</span>
            <span className="font-semibold">Earlier</span>
            <span className="text-muted-foreground">
              {a.month} {a.day} – {b.month === a.month ? "" : `${b.month} `}
              {b.day} · {earlierShows} {earlierShows === 1 ? "show" : "shows"}
            </span>
          </summary>
          <ol className="space-y-3 px-4 pb-3">
            <Segments rows={earlier} open={null} expand={expand} />
          </ol>
        </details>
      )}
      <ol className="mt-4 space-y-4">
        <Segments rows={upcoming} open={openDay(upcoming)} expand={expand} />
      </ol>
    </div>
  );
}
