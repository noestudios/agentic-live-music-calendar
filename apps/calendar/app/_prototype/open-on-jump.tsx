"use client";

/**
 * PROTOTYPE · a jump to a day opens that day.
 *
 * On a phone every day but today is folded (day-fold.tsx). The day strip, "Tonight" and
 * "Weekend" are links to a day's anchor (#day-2026-10-09), so without this they scrolled to a
 * closed band and left the reader to tap it again. Arriving at a day by any of them, or by a
 * shared link that ends in the anchor, now opens it.
 *
 * Renders nothing. It listens for the address's #anchor changing, and for a press on a jump
 * link, because pressing the link for the day you are already on changes nothing in the
 * address. It only ever opens a day and never closes one: what the reader opened stays open.
 */
import { useEffect } from "react";

function openDay(hash: string) {
  if (!hash.startsWith("#day-")) return;
  // The anchor is the day's <li>; its fold is the <details> directly inside (agenda-plus.tsx).
  const fold = document.getElementById(hash.slice(1))?.querySelector(":scope > details");
  if (fold instanceof HTMLDetailsElement) fold.open = true;
}

export function OpenOnJump() {
  useEffect(() => {
    const onHash = () => openDay(window.location.hash);
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#day-"]') : null;
      if (link) openDay(link.getAttribute("href")!);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
