/**
 * PROTOTYPE · Variant A: "Wrap". Venue columns wrap onto new lines instead of
 * scrolling sideways.
 *
 * Phones get one column, so everything is a straight vertical scroll. Wider
 * screens fit as many 15rem columns as they can. On a busy night only the first
 * few venues show, and a link leads to the night's own page for the rest, so one
 * Friday can't push the rest of the month out of reach or weigh the page down.
 *
 * On a phone each day is folded to its heading and show count, with today open
 * (day-fold.tsx), and a show block carries a small poster where the show has one.
 * Venues are in the night's order (venue-order.ts), not always A first.
 *
 * Keeps CAL-1's mental model (venues as columns, shows as blocks) and removes
 * the hidden-content problem. The cost is height on busy nights.
 */
import Link from "next/link";
import { formatDayHeading } from "@/lib/dates";
import type { CalendarRow, VenueColumn } from "@/lib/calendar";
import { ShowBlock } from "@/app/_components/show-block";
import { DayFold, openDay } from "./day-fold";

const VISIBLE_VENUES = 6;

function Column({ column }: { column: VenueColumn }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 font-medium">
        <Link className="underline" href={`/venue/${column.venue.id}`}>
          {column.venue.name}
        </Link>
      </h3>
      <div className="space-y-2">
        {column.shows.map((show) => (
          <ShowBlock key={show.id} show={show} withVenue={false} withPoster />
        ))}
      </div>
    </section>
  );
}

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]";

const showCount = (row: CalendarRow) => row.venues.reduce((n, c) => n + c.shows.length, 0);

export function WrapGrid({ rows }: { rows: CalendarRow[] }) {
  const open = openDay(rows);
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => {
        const first = row.venues.slice(0, VISIBLE_VENUES);
        const rest = row.venues.length - first.length;
        const shows = showCount(row);
        return (
          <li key={row.date} aria-current={row.isToday ? "date" : undefined}>
            {/* The <details> is the two-column grid on wide screens: its summary (the date) is
                the left column and its content the right one. */}
            <DayFold
              open={row.date === open}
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
                  {/* Past the first few venues the night is one link to its own page. Hiding
                      the others behind a <details> still sent every one of them. */}
                  <p className="mt-3 text-sm">
                    <Link className="inline-flex min-h-8 items-center rounded-md border px-3 font-medium" href={`/day/${row.date}`}>
                      {rest > 0 ? `All ${row.venues.length} venues this night (${rest} more) ›` : "Open this night ›"}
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
