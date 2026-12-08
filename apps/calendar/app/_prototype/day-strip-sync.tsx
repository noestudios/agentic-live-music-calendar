"use client";

/**
 * PROTOTYPE · B2's "you are here" for the day strip. Watches which day's band
 * is pinned under the strip, outlines that day's chip, and scrolls the strip so
 * the chip stays in view. With JavaScript off the strip still works as plain
 * jump links; this only adds the position cue.
 */
import { useEffect, useRef, type ReactNode } from "react";

export function DayStripSync({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const days = [...document.querySelectorAll<HTMLElement>("[data-day]")];
    let active: string | null = null;

    function update() {
      // The current day is the last one whose top has passed the strip's bottom edge.
      const line = strip!.getBoundingClientRect().bottom + 8;
      let current = days[0]?.dataset.day ?? null;
      for (const d of days) if (d.getBoundingClientRect().top <= line) current = d.dataset.day ?? current;
      if (current === active) return;
      active = current;
      for (const chip of strip!.querySelectorAll<HTMLElement>("[data-chip]")) {
        const on = chip.dataset.chip === current;
        chip.toggleAttribute("data-active", on);
        if (on) {
          const box = chip.getBoundingClientRect();
          const scroller = chip.closest("ol")!;
          const sBox = scroller.getBoundingClientRect();
          if (box.left < sBox.left || box.right > sBox.right) {
            scroller.scrollTo({ left: scroller.scrollLeft + box.left - sBox.left - sBox.width / 2 + box.width / 2, behavior: "smooth" });
          }
        }
      }
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return <div ref={ref}>{children}</div>;
}
