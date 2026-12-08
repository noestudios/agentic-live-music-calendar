/**
 * PROTOTYPE ONLY: which calendar layout to draw, and whether to pad the data
 * with fake venues to show how each layout behaves at metro scale.
 *
 * Read from a cookie set by <LayoutSwitcher>, so the choice survives filter
 * changes without adding anything to the real URL scheme (NAV-3). A `?layout=`
 * or `?stress=` query param overrides the cookie, so a specific variant can be
 * linked or screenshotted directly.
 */
import { cookies } from "next/headers";
import type { SearchParams } from "@/lib/params";

export const LAYOUTS = ["current", "wrap", "agenda", "agenda2", "scroll"] as const;
export type Layout = (typeof LAYOUTS)[number];

export const LAYOUT_COOKIE = "proto-layout";
export const STRESS_COOKIE = "proto-stress";

export type LayoutChoice = { layout: Layout; stress: boolean };

function asLayout(raw: unknown): Layout | null {
  return LAYOUTS.includes(raw as Layout) ? (raw as Layout) : null;
}

export async function readLayoutChoice(searchParams: SearchParams): Promise<LayoutChoice> {
  const jar = await cookies();
  const layout =
    asLayout(searchParams.layout) ?? asLayout(jar.get(LAYOUT_COOKIE)?.value) ?? "current";
  const stressParam = searchParams.stress;
  const stress =
    stressParam !== undefined ? stressParam === "1" : jar.get(STRESS_COOKIE)?.value === "1";
  return { layout, stress };
}
