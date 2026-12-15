/**
 * PROTOTYPE ONLY: which calendar layout to draw, and whether to pad the data
 * with fake venues to show how each layout behaves at metro scale: +30 for a Twin Cities
 * beta, +200 for a big metro (stress.ts).
 *
 * Read from a cookie set by <LayoutSwitcher>, so the choice survives filter
 * changes without adding anything to the real URL scheme (NAV-3). A `?layout=`
 * or `?stress=` query param overrides the cookie, so a specific variant can be
 * linked or screenshotted directly.
 */
import { cookies } from "next/headers";
import type { SearchParams } from "@/lib/params";

// There was a variant B ("agenda"), a plain time-sorted list. B2 grew out of it and replaced it;
// B2 keeps its name so that earlier notes about "B2" still point at the right thing. A stale
// "agenda" cookie or `?layout=agenda` falls back to the current layout.
export const LAYOUTS = ["current", "wrap", "agenda2", "scroll"] as const;
export type Layout = (typeof LAYOUTS)[number];

export const LAYOUT_COOKIE = "proto-layout";
export const STRESS_COOKIE = "proto-stress";

/** How many fake venues to add: none, the +30 study, or the +200 big-metro study on top of it. */
export type Scale = 0 | 30 | 200;
// The cookie and `?stress=` value for each scale. "1" has meant +30 since the first study.
const SCALE_BY_VALUE: Record<string, Scale> = { "0": 0, "1": 30, "2": 200 };

/** `stress` is "any fake data at all" (the detail pages only need that); `scale` says how much. */
export type LayoutChoice = { layout: Layout; stress: boolean; scale: Scale };

function asLayout(raw: unknown): Layout | null {
  return LAYOUTS.includes(raw as Layout) ? (raw as Layout) : null;
}

export async function readLayoutChoice(searchParams: SearchParams): Promise<LayoutChoice> {
  const jar = await cookies();
  const layout =
    asLayout(searchParams.layout) ?? asLayout(jar.get(LAYOUT_COOKIE)?.value) ?? "current";
  const stressParam = searchParams.stress;
  const raw = stressParam !== undefined ? String(stressParam) : (jar.get(STRESS_COOKIE)?.value ?? "0");
  const scale = SCALE_BY_VALUE[raw] ?? 0;
  return { layout, stress: scale > 0, scale };
}
