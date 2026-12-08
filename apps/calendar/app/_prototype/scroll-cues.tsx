/**
 * PROTOTYPE · Variant C: "Scroll+". Keeps CAL-1 as written (dates down,
 * venues across) and fixes discoverability only: a venue count, edge fades,
 * prev/next buttons on desktop, and slightly narrower columns on phones so
 * more of the next venue peeks in.
 *
 * The minimal-change option. It shows how far the current requirement can be
 * pushed before the layout itself has to change.
 */
import Link from "next/link";
import { formatDayHeading } from "@/lib/dates";
import type { CalendarRow } from "@/lib/calendar";
import { ShowBlock } from "@/app/_components/show-block";
import { ScrollCuesRow } from "./scroll-cues-row";

export function ScrollCues({ rows }: { rows: CalendarRow[] }) {
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => (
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
          </h2>
          {row.venues.length === 0 ? (
            <p className="py-1 text-sm text-muted-foreground">Nothing listed</p>
          ) : (
            <ScrollCuesRow count={row.venues.length}>
              {row.venues.map((column) => (
                <section key={column.venue.id} className="w-[min(72vw,15rem)] shrink-0 snap-start">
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
              ))}
            </ScrollCuesRow>
          )}
        </li>
      ))}
    </ol>
  );
}
