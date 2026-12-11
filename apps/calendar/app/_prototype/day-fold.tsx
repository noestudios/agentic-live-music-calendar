/**
 * PROTOTYPE · one day that is folded shut on a phone and always open on a wider screen.
 *
 * Ari's suggestion for phones (December 11, 2026): show the list of days first, each with its
 * number of shows, and let the reader open the day they want as a vertical list. That turns a
 * four-week page from thousands of rows into about 28 lines, with today already open.
 *
 * A native <details>, so it works with no script, by keyboard, and with find-in-page (the
 * browser opens a folded day when the search lands inside it). On screens from `sm` up there
 * is room, so the fold is switched off in CSS: the content is forced visible whether or not
 * the <details> is open, and the summary stops being a control. That relies on the
 * ::details-content pseudo-element (Chrome 131, Safari 18.4, Firefox 143); an older browser
 * shows the folded list on a wide screen too, which still works.
 *
 * The summary must not contain a link (a control inside a control), so each layout puts its
 * "open this night" link in the content.
 */
import type { ReactNode } from "react";

export function DayFold({
  open,
  summary,
  children,
  className = "",
  summaryClassName = "",
}: {
  open: boolean;
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
}) {
  // `min-w-0` on the content box: where a layout makes this <details> a grid (A and C on wide
  // screens), the content box is the grid item, and without it the box grows as wide as its
  // content. Layout C's sideways row then had nothing to scroll and ran off the page.
  return (
    <details open={open} className={`group/day [&::details-content]:min-w-0 sm:[&::details-content]:[content-visibility:visible] ${className}`}>
      <summary
        className={`flex cursor-pointer list-none items-center gap-3 sm:pointer-events-none sm:cursor-auto [&::-webkit-details-marker]:hidden ${summaryClassName}`}
      >
        {summary}
        {/* Phones only: which way the fold will go. */}
        <span aria-hidden="true" className="text-lg leading-none transition-transform group-open/day:rotate-90 sm:hidden">
          ›
        </span>
      </summary>
      {children}
    </details>
  );
}

/** Which day starts open: today, or the first day with anything on when today is not in view. */
export function openDay(rows: { date: string; isToday: boolean; venues: unknown[] }[]): string | null {
  return (rows.find((r) => r.isToday) ?? rows.find((r) => r.venues.length > 0))?.date ?? null;
}
