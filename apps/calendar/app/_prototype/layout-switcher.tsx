"use client";

/**
 * PROTOTYPE ONLY: a floating bar for flipping between calendar layouts and
 * choosing how much fake metro-scale data to add (none, +30 venues, +200 more). Sets a cookie and re-renders on the server;
 * the page's real URL (and its filters) are untouched.
 */
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

const OPTIONS: { value: string; label: string }[] = [
  { value: "current", label: "Current" },
  { value: "wrap", label: "A" },
  { value: "agenda", label: "B" },
  { value: "agenda2", label: "B2" },
  { value: "scroll", label: "C" },
];

// Outside the component: writing a browser global is a side effect, not render logic.
function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

// The cookie value for each data size (layout-choice.ts reads it back).
const SCALES: { value: string; scale: number; label: string; name: string }[] = [
  { value: "0", scale: 0, label: "Real", name: "Sample data only" },
  { value: "1", scale: 30, label: "+30", name: "Add 30 fake venues" },
  { value: "2", scale: 200, label: "+200", name: "Add 250 fake venues, a big metro" },
];

export function LayoutSwitcher({ layout, scale }: { layout: string; scale: number }) {
  const scaleValue = SCALES.find((s) => s.scale === scale)?.value ?? "0";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // A ?layout= / ?stress= link also saves its choice, so it survives the next
  // filter change (filter hrefs carry only the real filter params).
  useEffect(() => {
    writeCookie("proto-layout", layout);
    writeCookie("proto-stress", scaleValue);
  }, [layout, scaleValue]);

  function set(name: string, value: string) {
    writeCookie(name, value);
    // Drop any ?layout= / ?stress= override so the cookie takes effect.
    const url = new URL(window.location.href);
    url.searchParams.delete("layout");
    url.searchParams.delete("stress");
    startTransition(() => {
      router.replace(url.pathname + url.search, { scroll: false });
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label="Prototype layout switcher"
      className="fixed inset-x-0 bottom-16 z-50 mx-auto flex w-fit max-w-[calc(100vw-1rem)] items-center gap-0.5 whitespace-nowrap rounded-full border bg-background/95 p-1 text-xs shadow-lg backdrop-blur sm:bottom-3"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={layout === o.value}
          onClick={() => set("proto-layout", o.value)}
          className="min-h-8 rounded-full px-2.5 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {o.label}
        </button>
      ))}
      <span role="group" aria-label="Fake data" className="flex items-center gap-0.5 border-l pl-1.5">
        {SCALES.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-label={s.name}
            aria-pressed={scaleValue === s.value}
            onClick={() => set("proto-stress", s.value)}
            className="min-h-8 rounded-full px-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {s.label}
          </button>
        ))}
      </span>
      <span role="status" className="sr-only">
        {isPending ? "Updating" : ""}
      </span>
    </div>
  );
}
