/**
 * PROTOTYPE · Variant A: "Wrap". Venue columns wrap onto new lines instead of
 * scrolling sideways.
 *
 * Phones get one column, so everything is a straight vertical scroll. Wider
 * screens fit as many 15rem columns as they can. On a busy night only the first
 * few venues show, and "Show all N venues" lists that one night in full on the same
 * page (expand.ts), so one Friday can't push the rest of the month out of reach or
 * weigh the page down.
 *
 * On a phone each day is folded to its heading and show count, with today open
 * (day-fold.tsx). Each venue is a card with a row per show; a row is one link, to the
 * show, and carries a small poster where the show has one. Venues are A to Z.
 *
 * Keeps CAL-1's mental model (venues as columns, shows as blocks) and removes
 * the hidden-content problem. The cost is height on busy nights.
 */
import Link from "next/link";
import type { CalendarRow, VenueColumn } from "@/lib/calendar";
import { formatDayHeading, nightSortKey } from "@/lib/dates";
import { ShowRow } from "./agenda-plus";
import { DayFold, openDay } from "./day-fold";
import type { Expand } from "./expand";

const VISIBLE_VENUES = 6;

// One venue's night as a card: the name, then a row per show. One link per show (Ari, December
// 15, 2026): the row goes to the show page, which links on to the venue and the artists, so the
// venue's name here is a heading and not a link. The rows are B2's (ShowRow in agenda-plus.tsx),
// which also brings the small poster.
function Column({ column }: { column: VenueColumn }) {
  const shows = [...column.shows].sort((a, b) => nightSortKey(a.start_time) - nightSortKey(b.start_time));
  return (
    <section className="min-w-0 rounded-lg border bg-card px-3 pt-3">
      <h3 className="font-medium [overflow-wrap:anywhere]">{column.venue.name}</h3>
      <ul className="divide-y divide-border/60">
        {shows.map((show) => (
          <ShowRow key={show.id} show={show} withTime="stated" withVenue="hidden" withPoster />
        ))}
      </ul>
    </section>
  );
}

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]";

const showCount = (row: CalendarRow) => row.venues.reduce((n, c) => n + c.shows.length, 0);

export function WrapGrid({ rows, expand }: { rows: CalendarRow[]; expand: Expand }) {
  const open = openDay(rows);
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => {
        // The night listed in full (expand.ts), or its first venues.
        const full = expand.date === row.date;
        const first = full ? row.venues : row.venues.slice(0, VISIBLE_VENUES);
        const rest = row.venues.length - first.length;
        const shows = showCount(row);
        return (
          <li key={row.date} id={`day-${row.date}`} aria-current={row.isToday ? "date" : undefined} className="scroll-mt-2">
            {/* The <details> is the two-column grid on wide screens: its summary (the date) is
                the left column and its content the right one. */}
            <DayFold
              open={row.date === open || full}
              className="py-3 md:grid md:grid-cols-[9rem_1fr] md:gap-3"
              summaryClassName="sticky top-0 z-10 bg-background py-1 md:self-start"
              summary={
                <h2 className="min-w-0 flex-1 text-base font-semibold">
                  {formatDayHeading(row.date)}
                  {row.isToday && (
                    <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
                      Today
                    </span>
                  )}
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    {shows === 0
                      ? "Nothing listed"
                      : `${shows} ${shows === 1 ? "show" : "shows"} at ${row.venues.length} ${row.venues.length === 1 ? "venue" : "venues"}`}
                  </span>
                </h2>
              }
            >
              {row.venues.length > 0 && (
                <div className="min-w-0 pt-2 md:pt-0">
                  <div className={GRID}>
                    {first.map((c) => (
                      <Column key={c.venue.id} column={c} />
                    ))}
                  </div>
                  {/* Past the first few venues, the rest of the night is listed here when asked
                      for: the link reloads the calendar with this one night in full (expand.ts).
                      Hiding the others behind a <details> sent every one of them, every night. */}
                  <p className="mt-3 flex flex-wrap gap-2 text-sm">
                    {rest > 0 && (
                      <Link className="inline-flex min-h-8 items-center rounded-md border px-3 font-medium" href={expand.href(row.date)}>
                        Show all {row.venues.length} venues ({rest} more)
                      </Link>
                    )}
                    {full && row.venues.length > VISIBLE_VENUES && (
                      <Link className="inline-flex min-h-8 items-center rounded-md border px-3 font-medium" href={expand.href(null)}>
                        Show fewer
                      </Link>
                    )}
                    <Link className="inline-flex min-h-8 items-center px-1 underline" href={`/day/${row.date}`}>
                      Open this night
                    </Link>
                  </p>
                </div>
              )}
            </DayFold>
          </li>
        );
      })}
    </ol>
  );
}
