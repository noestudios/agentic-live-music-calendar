"use client";

/**
 * PROTOTYPE · a small square poster that opens the whole poster in a pop-up.
 *
 * A poster in the calendar is cropped to a square so every listing takes the same room, and a
 * crop cuts off most of a portrait flyer or a wide banner. The square is therefore a button:
 * pressing it opens the uncropped poster in a native <dialog> (focus is trapped and Escape
 * closes it without any code here), with a link on to the show's page.
 *
 * Client Component because showModal() is a script call. It holds no images of its own: the
 * two <img>s are rendered on the server by RemoteImage and passed in, so the app keeps its one
 * place that renders a remote image (B4-D4). The full-size image is lazy, so it is not
 * requested until the pop-up is opened.
 */
import Link from "next/link";
import { useRef, type ReactNode } from "react";

export function PosterPeek({
  thumb,
  full,
  label,
  caption,
  note,
  href,
  className = "size-14",
}: {
  thumb: ReactNode;
  full: ReactNode;
  /** The button's accessible name: what pressing it shows. */
  label: string;
  caption: string;
  /** Where a stand-in poster came from (posters.ts); null for a show's own poster. */
  note: string | null;
  /** The show's page, for the pop-up's "Show details" link. Left out on that page itself. */
  href?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => ref.current?.showModal()}
        className={`relative block shrink-0 cursor-zoom-in overflow-hidden rounded-[2px] bg-muted ring-foreground ring-inset hover:ring-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${className}`}
      >
        {thumb}
      </button>
      {/* A press on the backdrop lands on the <dialog> itself (its content is the inner div),
          which is how "click outside to close" is told apart from a click on the poster.
          `m-auto`: Tailwind's reset removes the margin that centers a dialog. */}
      <dialog
        ref={ref}
        aria-label={label}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto max-h-[92dvh] w-[min(92vw,34rem)] overflow-auto bg-background p-0 text-foreground backdrop:bg-black/75"
      >
        <div className="p-3">
          <div className="flex justify-center bg-muted">{full}</div>
          <p className="mt-3 text-base font-semibold leading-snug [overflow-wrap:anywhere]">{caption}</p>
          {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
          <div className="mt-3 flex items-center gap-2">
            {href && (
              <Link
                href={href}
                className="inline-flex min-h-9 items-center border border-foreground bg-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] text-background"
              >
                Show details ›
              </Link>
            )}
            <form method="dialog" className="ml-auto">
              <button className="inline-flex min-h-9 items-center border border-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background">
                Close
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
