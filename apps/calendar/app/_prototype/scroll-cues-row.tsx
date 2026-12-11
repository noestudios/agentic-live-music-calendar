"use client";

/**
 * PROTOTYPE · Variant C's row: the current sideways scroller, plus cues that
 * say there is more and how much.
 *
 *  - a count, and "scroll for more" when the row overflows
 *  - edge fades that appear only on the side with hidden content
 *  - previous/next buttons on pointer devices (hidden on touch, where a swipe
 *    is the natural gesture), which move one column at a time
 *
 * The keyboard behavior of the real `ScrollRow` (scroll a focused link's
 * column into view) is kept.
 */
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

export function ScrollCuesRow({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () =>
      setEdges({
        left: row.scrollLeft > 4,
        right: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
      });
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  function page(direction: 1 | -1) {
    const row = ref.current;
    const column = row?.querySelector("section");
    if (!row || !column) return;
    row.scrollBy({ left: direction * (column.getBoundingClientRect().width + 12), behavior: "smooth" });
  }

  function revealColumn(event: FocusEvent<HTMLDivElement>) {
    const row = event.currentTarget;
    const target = event.target as HTMLElement;
    if (!target.matches(":focus-visible")) return;
    const column = target.closest("section");
    if (!column || column.parentElement !== row) return;
    const rowBox = row.getBoundingClientRect();
    const box = column.getBoundingClientRect();
    if (box.left >= rowBox.left - 1 && box.right <= rowBox.right + 1) return;
    row.scrollTo({ left: row.scrollLeft + (box.left - rowBox.left) });
  }

  const overflows = edges.left || edges.right;

  return (
    <div className="min-w-0">
      <div className="mb-2 flex min-h-8 items-center gap-2 text-xs text-muted-foreground">
        <span>
          {count} {count === 1 ? "venue" : "venues"}
        </span>
        {overflows && <span aria-hidden="true">· scroll for more →</span>}
        {overflows && (
          <span className="ml-auto hidden gap-1 [@media(hover:hover)]:flex">
            <button
              type="button"
              onClick={() => page(-1)}
              disabled={!edges.left}
              aria-label="Previous venues"
              className="size-8 rounded-full border text-foreground disabled:opacity-30"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => page(1)}
              disabled={!edges.right}
              aria-label="More venues"
              className="size-8 rounded-full border text-foreground disabled:opacity-30"
            >
              →
            </button>
          </span>
        )}
      </div>
      <div className="relative">
        <div
          ref={ref}
          onFocus={revealColumn}
          className="flex gap-3 pb-2 max-sm:flex-col sm:snap-x sm:snap-mandatory sm:overflow-x-auto sm:overscroll-x-contain"
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-background transition-opacity ${edges.left ? "opacity-100" : "opacity-0"}`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background transition-opacity ${edges.right ? "opacity-100" : "opacity-0"}`}
        />
      </div>
    </div>
  );
}
