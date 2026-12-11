/**
 * PROTOTYPE · Variant B: "Agenda". Each date is a time-sorted list of shows,
 * one compact row per show: time | artists | venue · price.
 *
 * Drops the venue-as-column idea entirely: the venue becomes a property of the
 * show, not a container for it. This is the pattern most listings sites use,
 * because it scales linearly (50 venues is 50 rows, never sideways) and it
 * answers the question most people actually bring ("what's on tonight, and
 * when?"). Leading with the artist names is SHW-8's "venue and artist as the
 * focus", read as a row.
 *
 * "Time not listed" shows sort last, under a "TBA" time cell, which keeps the
 * "wrong never" rule (no made-up times) without leading the row with the
 * caveat.
 */
import Link from "next/link";
import { formatDayHeading, formatShowTime, nightSortKey } from "@/lib/dates";
import type { CalendarRow } from "@/lib/calendar";
import { formatAdmission, orderedLineup } from "@/lib/show-format";
import type { ShowSummary } from "@/lib/types";
import { showHeading } from "./kinds";

function AgendaRow({ show }: { show: ShowSummary }) {
  const time = formatShowTime(show.date, show.start_time);
  const admission = formatAdmission(show);
  const lineup = orderedLineup(show.lineup);
  // A night with its own name and no artist, or one that is not music (kinds.ts).
  const { heading, hosts, tag, noActs } = showHeading(show, lineup.map((e) => e.artist.name));
  const titled = hosts.length > 0 || heading[0] !== lineup[0]?.artist.name;
  return (
    <li className="grid grid-cols-[4.5rem_1fr] gap-x-3 py-2 sm:grid-cols-[5.5rem_1fr]">
      <Link
        href={`/show/${show.id}`}
        className="relative pt-0.5 text-sm tabular-nums text-muted-foreground hover:text-foreground hover:underline"
      >
        {time ?? "TBA"}
        <span className="sr-only">
          {time ? "" : ", time not listed"}, show details
        </span>
      </Link>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p className="font-medium">
          {tag && <span className="mr-1.5 border border-foreground/50 px-1 text-[11px] font-semibold uppercase tracking-[0.06em]">{tag}</span>}
          {titled && (
            <Link className="hover:underline" href={`/show/${show.id}`}>
              {heading[0]}
            </Link>
          )}
          {titled && hosts.length > 0 && <span className="font-normal text-muted-foreground"> · hosted by </span>}
          {titled && noActs && <span className="font-normal text-muted-foreground"> · no acts named</span>}
          {lineup.map((entry, i) => (
            <span key={entry.artist.id}>
              {i > 0 && <span className="text-muted-foreground">, </span>}
              <Link className="hover:underline" href={`/artist/${entry.artist.id}`}>
                {entry.artist.name}
              </Link>
            </span>
          ))}
        </p>
        <p className="text-sm text-muted-foreground">
          <Link className="underline decoration-muted-foreground/40 hover:text-foreground" href={`/venue/${show.venue.id}`}>
            {show.venue.name}
          </Link>
          {admission && <> · {admission}</>}
        </p>
      </div>
    </li>
  );
}

export function AgendaList({ rows }: { rows: CalendarRow[] }) {
  return (
    <ol className="mt-6 divide-y">
      {rows.map((row) => {
        const shows = row.venues
          .flatMap((c) => c.shows)
          .sort(
            (a, b) =>
              nightSortKey(a.start_time) - nightSortKey(b.start_time) ||
              a.venue.name.localeCompare(b.venue.name, "en-US"),
          );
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
              {shows.length > 0 && (
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {shows.length} {shows.length === 1 ? "show" : "shows"}
                </span>
              )}
            </h2>
            {shows.length === 0 ? (
              <p className="py-1 text-sm text-muted-foreground">Nothing listed</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {shows.map((show) => (
                  <AgendaRow key={show.id} show={show} />
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
