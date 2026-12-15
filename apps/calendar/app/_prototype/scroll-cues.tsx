/**
 * PROTOTYPE · Variant C: "Scroll+". Keeps CAL-1 as written (dates down,
 * venues across) and fixes discoverability only: a venue count, edge fades,
 * prev/next buttons on desktop, and slightly narrower columns on phones so
 * more of the next venue peeks in.
 *
 * On a phone the sideways row is the problem, so there each day is folded to its heading
 * and show count (day-fold.tsx) and, opened, stacks its venues in one column.
 *
 * The minimal-change option. It shows how far the current requirement can be
 * pushed before the layout itself has to change.
 */
import Link from "next/link";
import { formatDayHeading, nightSortKey } from "@/lib/dates";
import type { CalendarRow } from "@/lib/calendar";
import { ShowRow } from "./agenda-plus";
import { DayFold, openDay } from "./day-fold";
import { ScrollCuesRow } from "./scroll-cues-row";

// A sideways row of 174 venues is not something anyone scrolls through, and sending it made
// the page enormous. The row holds this many; the last tile links to the whole night.
const VISIBLE_VENUES = 10;

export function ScrollCues({ rows }: { rows: CalendarRow[] }) {
  const open = openDay(rows);
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => {
        const shows = row.venues.reduce((n, c) => n + c.shows.length, 0);
        return (
          <li key={row.date} aria-current={row.isToday ? "date" : undefined}>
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
                    {shows === 0 ? "Nothing listed" : `${shows} ${shows === 1 ? "show" : "shows"}`}
                  </span>
                </h2>
              }
            >
              {row.venues.length > 0 && (
                <div className="min-w-0 pt-2 md:pt-0">
                  <ScrollCuesRow count={row.venues.length}>
                    {row.venues.slice(0, VISIBLE_VENUES).map((column) => (
                      // One link per show, as in A and B2: the venue's name is a heading, and
                      // each row goes to the show page.
                      <section key={column.venue.id} className="w-full shrink-0 snap-start rounded-lg border bg-card px-3 pt-3 sm:w-[16rem]">
                        <h3 className="font-medium [overflow-wrap:anywhere]">{column.venue.name}</h3>
                        <ul className="divide-y divide-border/60">
                          {[...column.shows]
                            .sort((a, b) => nightSortKey(a.start_time) - nightSortKey(b.start_time))
                            .map((show) => (
                              <ShowRow key={show.id} show={show} withTime="stated" withVenue="hidden" withPoster />
                            ))}
                        </ul>
                      </section>
                    ))}
                    {row.venues.length > VISIBLE_VENUES && (
                      <Link
                        href={`/day/${row.date}`}
                        className="flex w-full shrink-0 snap-start items-center justify-center rounded-lg border p-3 text-sm font-medium underline sm:w-[16rem]"
                      >
                        {row.venues.length - VISIBLE_VENUES} more {row.venues.length - VISIBLE_VENUES === 1 ? "venue" : "venues"} this night ›
                      </Link>
                    )}
                  </ScrollCuesRow>
                  <p className="mt-2 text-sm">
                    <Link className="underline" href={`/day/${row.date}`}>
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
