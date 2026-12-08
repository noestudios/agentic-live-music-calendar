"use client";

/**
 * PROTOTYPE · B2's day strip behavior:
 *
 *  - "You are here": outlines the chip of the day whose band is pinned under
 *    the strip, and keeps that chip scrolled into view.
 *  - No scrollbars. The strip scrolls by swipe, trackpad, or keyboard (Tab moves
 *    through the day links). Edge fades show there is more on that side,
 *    and on pointer devices ‹ › buttons move a week at a time.
 *
 * With JavaScript off, the strip is still a row of plain jump links.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

export function DayStripSync({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const root = ref.current;
    const scroller = root?.querySelector("ol");
    if (!root || !scroller) return;
    const days = [...document.querySelectorAll<HTMLElement>("[data-day]")];
    let active: string | null = null;

    function updateEdges() {
      setEdges({
        left: scroller!.scrollLeft > 4,
        right: scroller!.scrollLeft + scroller!.clientWidth < scroller!.scrollWidth - 4,
      });
    }

    function updateActive() {
      // The current day is the last one whose top has passed the strip's bottom edge.
      const line = root!.getBoundingClientRect().bottom + 8;
      let current = days[0]?.dataset.day ?? null;
      for (const d of days) if (d.getBoundingClientRect().top <= line) current = d.dataset.day ?? current;
      if (current === active) return;
      active = current;
      for (const chip of root!.querySelectorAll<HTMLElement>("[data-chip]")) {
        const on = chip.dataset.chip === current;
        chip.toggleAttribute("data-active", on);
        if (on) {
          const box = chip.getBoundingClientRect();
          const sBox = scroller!.getBoundingClientRect();
          if (box.left < sBox.left || box.right > sBox.right) {
            scroller!.scrollTo({ left: scroller!.scrollLeft + box.left - sBox.left - sBox.width / 2 + box.width / 2, behavior: "smooth" });
          }
        }
      }
    }

    updateActive();
    updateEdges();
    window.addEventListener("scroll", updateActive, { passive: true });
    scroller.addEventListener("scroll", updateEdges, { passive: true });
    const observer = new ResizeObserver(updateEdges);
    observer.observe(scroller);
    return () => {
      window.removeEventListener("scroll", updateActive);
      scroller.removeEventListener("scroll", updateEdges);
      observer.disconnect();
    };
  }, []);

  function week(direction: 1 | -1) {
    const scroller = ref.current?.querySelector("ol");
    const chip = scroller?.querySelector("li");
    if (!scroller || !chip) return;
    scroller.scrollBy({ left: direction * 7 * chip.getBoundingClientRect().width, behavior: "smooth" });
  }

  const arrow =
    "absolute top-1/2 z-10 hidden size-7 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-sm shadow-sm [@media(hover:hover)]:flex";

  return (
    <div ref={ref} className="relative">
      {children}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-background transition-opacity ${edges.left ? "opacity-100" : "opacity-0"}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background transition-opacity ${edges.right ? "opacity-100" : "opacity-0"}`}
      />
      {edges.left && (
        <button type="button" onClick={() => week(-1)} aria-label="Earlier week" className={`${arrow} left-0`}>
          ‹
        </button>
      )}
      {edges.right && (
        <button type="button" onClick={() => week(1)} aria-label="Later week" className={`${arrow} right-0`}>
          ›
        </button>
      )}
    </div>
  );
}
