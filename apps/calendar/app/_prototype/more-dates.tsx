/**
 * PROTOTYPE (ux/calendar-layouts), variant B2: "More dates", the end of the calendar list.
 *
 * Time is navigation in B2, not a filter: the list is in date order, the date strip moves
 * within it, and this section moves past it. It replaces the "When" drop-down (CAL-3), which
 * mixed a rolling window ("Next four weeks") with whole calendar months that overlapped it
 * and included days already gone. That is a requirement change, for Ari to weigh.
 *
 *   Later ›                 the next window, as `?from=` (the venue page's paging, B4-D1:
 *                           the API fills `end`, so its length stays the server's decision
 *                           and is never named here)
 *   ‹ Earlier, Back to      only away from the default window
 *     upcoming
 *   Months                  jumps to whole months, as the existing `?month=` (CAL-3's data:
 *                           future months with shows, from /calendar/months), each with its
 *                           show count. Only months after this one: this month is the default
 *                           view, and an earlier one is over.
 *
 * Every link keeps the venue and artist filters, so "later" means "later, for these".
 */
import Link from "next/link";
import { windowLinks } from "@/lib/calendar-window";
import type { CalendarFilters } from "@/lib/calendar-href";
import { formatDayHeading, formatMonthLabel } from "@/lib/dates";
import type { CalendarMonth } from "@/lib/types";
import { protoHref, type ProtoState } from "./proto-href";

const BUTTON =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap border border-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The calendar URL for these filters (and scenes), in a given window: a `from` date, a
 * `month`, or neither (the default window).
 */
export function calendarHref(filters: CalendarFilters, state: ProtoState, at: { from?: string; month?: string } = {}) {
  return protoHref({ ...filters, month: at.month ?? null }, { ...state, from: at.from ?? null });
}

export function MoreDates({
  filters,
  start,
  end,
  isDefault,
  months,
  today,
  state,
}: {
  state: ProtoState;
  filters: CalendarFilters;
  start: string;
  end: string;
  isDefault: boolean;
  months: CalendarMonth[];
  today: string | null;
}) {
  const { earlier, later } = windowLinks(start, end);
  const thisMonth = today?.slice(0, 7) ?? null;
  const jumpMonths = months
    .map((m) => ({ value: `${m.year}-${pad(m.month)}`, label: formatMonthLabel(m.year, m.month), count: m.show_count }))
    // Later months only: this month is the default view, and an earlier one is over.
    .filter((m) => thisMonth === null || m.value > thisMonth);

  return (
    <nav aria-labelledby="more-dates" className="mt-12 border-t-2 border-foreground pt-4">
      <h2 id="more-dates" className="text-xl font-semibold">
        More dates
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Showing {formatDayHeading(start)} – {formatDayHeading(end)}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!isDefault && (
          <Link className={BUTTON} href={calendarHref(filters, state, { from: earlier })} rel="nofollow">
            ‹ Earlier
          </Link>
        )}
        <Link className={`${BUTTON} bg-foreground text-background hover:opacity-90`} href={calendarHref(filters, state, { from: later })} rel="nofollow">
          Later ›
        </Link>
        {!isDefault && (
          <Link className="ml-1 text-xs font-semibold uppercase tracking-[0.06em] underline underline-offset-4" href={calendarHref(filters, state)}>
            Back to upcoming
          </Link>
        )}
      </div>

      {jumpMonths.length > 0 && (
        <>
          <h3 className="mt-8 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Jump to a month</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {jumpMonths.map((m) => {
              const isCurrent = filters.month === m.value;
              return (
                <li key={m.value}>
                  <Link
                    href={calendarHref(filters, state, { month: m.value })}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex min-h-9 items-baseline gap-2 border px-3 py-1.5 text-sm hover:border-foreground ${
                      isCurrent ? "border-foreground bg-foreground text-background" : ""
                    }`}
                  >
                    <span className="font-semibold">{m.label}</span>
                    <span className={`text-xs tabular-nums ${isCurrent ? "" : "text-muted-foreground"}`}>
                      {m.count} {m.count === 1 ? "show" : "shows"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </nav>
  );
}
