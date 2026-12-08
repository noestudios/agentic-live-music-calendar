/**
 * PROTOTYPE · Variant A: "Wrap". Venue columns wrap onto new lines instead of
 * scrolling sideways.
 *
 * Phones get one column, so everything is a straight vertical scroll. Wider
 * screens fit as many 15rem columns as they can. On a busy night only the first
 * few venues show, and the rest sit behind a native <details> "Show all N
 * venues" (no JavaScript, keyboard- and screen-reader-friendly), so one Friday
 * can't push the rest of the month out of reach.
 *
 * Keeps CAL-1's mental model (venues as columns, shows as blocks) and removes
 * the hidden-content problem. The cost is height on busy nights.
 */
import Link from "next/link";
import { formatDayHeading } from "@/lib/dates";
import type { CalendarRow, VenueColumn } from "@/lib/calendar";
import { ShowBlock } from "@/app/_components/show-block";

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
          <ShowBlock key={show.id} show={show} withVenue={false} />
        ))}
      </div>
    </section>
  );
}

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]";

export function WrapGrid({ rows }: { rows: CalendarRow[] }) {
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => {
        const first = row.venues.slice(0, VISIBLE_VENUES);
        const rest = row.venues.slice(VISIBLE_VENUES);
        return (
          <li
            key={row.date}
            aria-current={row.isToday ? "date" : undefined}
            className="py-3 md:grid md:grid-cols-[9rem_1fr] md:gap-3"
          >
            <h2 className="sticky top-0 z-10 bg-background py-1 text-base font-semibold md:self-start">
              <Link className="underline" href={`/day/${row.date}`}>
                {formatDayHeading(row.date)}
              </Link>
              {row.isToday && (
                <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
                  Today
                </span>
              )}
              {row.venues.length > 0 && (
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {row.venues.length} {row.venues.length === 1 ? "venue" : "venues"}
                </span>
              )}
            </h2>

            {row.venues.length === 0 ? (
              <p className="py-1 text-sm text-muted-foreground">Nothing listed</p>
            ) : (
              <div className="min-w-0">
                <div className={GRID}>
                  {first.map((c) => (
                    <Column key={c.venue.id} column={c} />
                  ))}
                </div>
                {rest.length > 0 && (
                  <details className="group mt-3">
                    <summary className="inline-flex min-h-8 cursor-pointer items-center rounded-md border px-3 text-sm font-medium">
                      <span className="group-open:hidden">
                        Show all {row.venues.length} venues ({rest.length} more)
                      </span>
                      <span className="hidden group-open:inline">Show fewer</span>
                    </summary>
                    <div className={`${GRID} mt-3`}>
                      {rest.map((c) => (
                        <Column key={c.venue.id} column={c} />
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
