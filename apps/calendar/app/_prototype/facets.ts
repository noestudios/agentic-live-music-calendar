/**
 * PROTOTYPE · progressive (faceted) filtering for B2's filter bar.
 *
 * Each picker lists only the options that would return something, given
 * everything ELSE that's chosen:
 *
 *   venue options  = venues with a show in the date range by any chosen artist
 *   artist options = artists with a show in the date range at any chosen venue
 *
 * A picker ignores its own selections, because picks within one picker are
 * OR-ed (api-contract.md, "Filtering"): choosing a second venue must stay
 * possible after choosing the first. Picks across pickers are AND-ed, which is
 * why one picker narrows the other.
 *
 * Options with no matching shows stay listed with a 0, sorted after the rest,
 * and the picker dims and disables them (decided in review: hiding them made
 * it look as if a venue or artist wasn't covered at all). An option already
 * selected stays enabled even at 0, so it can still be removed.
 *
 * Counts are shows in the current date range (the four-week window or the
 * chosen month), so the date range narrows both pickers too.
 */
import type { ShowSummary } from "@/lib/types";

export type FacetOption = { id: number; name: string; count: number; selectable: boolean };

function facet(
  counts: Map<number, number>,
  all: { id: number; name: string }[],
  selected: number[],
): FacetOption[] {
  // Matching options first, then the zeros; each group keeps the API's
  // alphabetical order (Array.prototype.sort is stable).
  return all
    .map((o) => ({ id: o.id, name: o.name, count: counts.get(o.id) ?? 0, selectable: counts.has(o.id) || selected.includes(o.id) }))
    .sort((a, b) => Number(b.count > 0) - Number(a.count > 0));
}

export function venueFacet(shows: ShowSummary[], venues: { id: number; name: string }[], selected: number[]) {
  const counts = new Map<number, number>();
  for (const s of shows) counts.set(s.venue.id, (counts.get(s.venue.id) ?? 0) + 1);
  return facet(counts, venues, selected);
}

export function artistFacet(shows: ShowSummary[], artists: { id: number; name: string }[], selected: number[]) {
  const counts = new Map<number, number>();
  for (const s of shows) {
    // One show counts once per artist, even if a lineup lists the artist twice.
    for (const id of new Set(s.lineup.map((e) => e.artist.id))) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return facet(counts, artists, selected);
}
