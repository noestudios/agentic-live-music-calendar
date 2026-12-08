"use client";

/**
 * PROTOTYPE ONLY: a floating bar for flipping between calendar layouts and
 * toggling fake metro-scale data. Sets a cookie and re-renders on the server;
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

export function LayoutSwitcher({ layout, stress }: { layout: string; stress: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // A ?layout= / ?stress= link also saves its choice, so it survives the next
  // filter change (filter hrefs carry only the real filter params).
  useEffect(() => {
    writeCookie("proto-layout", layout);
    writeCookie("proto-stress", stress ? "1" : "0");
  }, [layout, stress]);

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
      <label className="flex min-h-8 items-center gap-1 border-l pl-2 pr-2.5">
        <input
          type="checkbox"
          aria-label="Add 30 fake venues"
          checked={stress}
          onChange={(e) => set("proto-stress", e.target.checked ? "1" : "0")}
        />
        +30
      </label>
      <span role="status" className="sr-only">
        {isPending ? "Updating" : ""}
      </span>
    </div>
  );
}
