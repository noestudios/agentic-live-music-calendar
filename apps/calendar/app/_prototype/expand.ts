/**
 * PROTOTYPE · opening one busy night in full, on the calendar itself.
 *
 * A busy night shows its first few venues. The rest used to be a link to the night's own page;
 * Ari's note (December 15, 2026) is that seeing the full night should keep you on the calendar.
 * Sending every night in full is what made the big-metro page 15 MB, so the full list is sent
 * for ONE night at a time: the link reloads the calendar with `?open=YYYY-MM-DD`, and the
 * server lists that night in full. It is URL state like the filters (arch-initial.md §4), so
 * an opened night can be shared and the Back button closes it.
 */
import type { SearchParams } from "@/lib/params";

export type Expand = {
  /** The night listed in full, or null. */
  date: string | null;
  /** The calendar's address with `date` opened (and scrolled to), or with none opened. */
  href: (date: string | null) => string;
};

export function readExpand(params: SearchParams): Expand {
  const raw = typeof params.open === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.open) ? params.open : null;
  return {
    date: raw,
    href: (date) => {
      // Everything else in the address is kept as it is: the filters, the layout, the window.
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (key === "open" || value === undefined) continue;
        for (const v of Array.isArray(value) ? value : [value]) query.append(key, v);
      }
      if (date) query.set("open", date);
      const q = query.toString();
      // Opening scrolls to the night; closing stays at it too, so the page does not jump to the top.
      const anchor = date ?? raw;
      return `/${q ? `?${q}` : ""}${anchor ? `#day-${anchor}` : ""}`;
    },
  };
}

/** No night opened and nothing to open: for callers with no address to work from (tests). */
export const NO_EXPAND: Expand = { date: null, href: () => "/" };
