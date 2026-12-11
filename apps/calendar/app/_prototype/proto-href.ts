/**
 * PROTOTYPE (ux/calendar-layouts): calendar URLs that carry B2's extra state.
 *
 * Ari's `buildCalendarHref` knows the documented keys (venue, artist, month). B2 adds four
 * of its own: `kind` (repeatable, kinds.ts: music, open mic, comedy, karaoke), `scene`
 * (repeatable, scenes.ts), `untagged=1` (include shows with no scene tags) and `from` (a
 * later window, more-dates.tsx). Every link and every filter change goes
 * through here, so none of them silently drops the others.
 *
 * Temporal-free and dependency-light on purpose: the filter bar (a Client Component) imports
 * it, and lib/dates.ts would pull the Temporal polyfill into the browser bundle.
 */
import { buildCalendarHref, type CalendarFilters } from "@/lib/calendar-href";

export type ProtoState = { from: string | null; kinds: string[]; scenes: string[]; untagged: boolean };

export function protoHref(filters: CalendarFilters, state: ProtoState): string {
  const href = buildCalendarHref(filters);
  const extra = new URLSearchParams();
  for (const k of state.kinds) extra.append("kind", k);
  for (const s of state.scenes) extra.append("scene", s);
  // "Include untagged" only means something while a scene is picked.
  if (state.untagged && state.scenes.length > 0) extra.set("untagged", "1");
  // A month and a `from` window don't combine; the month wins (page.tsx).
  if (state.from && filters.month === null) extra.set("from", state.from);
  const query = extra.toString();
  return query ? `${href}${href.includes("?") ? "&" : "?"}${query}` : href;
}
