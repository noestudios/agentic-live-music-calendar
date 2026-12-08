import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";
import { Geist } from "next/font/google";
import { getMetroOrNull, siteDescription } from "@/lib/metro";
import { getSiteContext } from "@/lib/site-context";
import { siteMetadata } from "@/lib/site-url";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

// localFont references to the default Turborepo-generated
// ./fonts/GeistVF.woff and GeistMonoVF.woff were removed here —
// those files are deliberately not committed to the repo (same
// decision as the default favicon; see docs/dev/env-setup.md Phase 1),
// so next/font/local can't resolve them and Vercel's build fails.
// The Geist font above (next/font/google) already covers this app's
// styling and is fetched at build time, no local file needed.

const SITE_NAME = "Agentic Live Music Calendar";

// `generateMetadata` is the App Router's replacement for hand-writing
// <title> and <meta> tags, in the form that may depend on data (a plain
// `export const metadata` object can't). `template` means a child page
// that exports `metadata = { title: "Venues" }` gets "Venues · Agentic
// Live Music Calendar" with no string-gluing of its own; `default` is used
// when a page sets no title. Placeholder name — no product name exists yet.
//
// The description names the metro, which comes from the API
// (`GET /metro`, v0.1-G24). `getMetroOrNull` never throws on an API outage —
// it returns null and `siteDescription` falls back to a generic sentence —
// so a down API costs the description its metro name, not the whole site.
// The metro call is shared with <MetroName> below through React's
// `cache()` (see getMetro in lib/api.ts): one API request per render
// (two on a page that calls `notFound()`, which renders the layout again).
//
// C4 adds the part that depends on WHERE the site is (`siteMetadata`, lib/site-url.ts): `metadataBase` and a
// per-route canonical when a zone is configured, and `robots: noindex` in every environment but production. They
// come from configuration and the proxy's validated slug, never from the raw `Host` header (C4-D8).
export async function generateMetadata(): Promise<Metadata> {
  const [metro, site] = await Promise.all([getMetroOrNull(), getSiteContext()]);
  return {
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: siteDescription(metro),
    ...siteMetadata(site),
  };
}

// ROOT LAYOUT — what it is and what it costs.
//
// A layout wraps every page beneath it and, crucially, is NOT re-rendered
// when you navigate between those pages: the header below stays mounted
// while `{children}` swaps. That's why shared chrome lives here, not in
// each page.
//
// This is a Server Component (no "use client"): it runs on the server and
// ships HTML, not JavaScript. `<Link>` is fine here — it's a client-capable
// component that Server Components may render; it prefetches the target
// route when it scrolls into view.
//
// There's no `await` in this layout's body, deliberately. The style
// guide's Streaming section: awaiting at the top of a layout blocks
// everything beneath it. The one thing the layout needs from the API (the
// metro name in the footer) lives in a small async child, <MetroName>,
// inside <Suspense>, so the header and the page's own content can stream
// to the browser before that call returns.
//
// Be precise about what <Suspense> buys here. It does NOT keep this shell
// statically prerenderable: without `cacheComponents`, a `no-store` fetch
// anywhere in the root layout makes EVERY route dynamic, including `/` and
// `/_not-found`. That is the accepted cost of decision B2-D1 (no persistent
// caching in B2; arch-initial.md §11): each request pays one extra, cheap
// /metro call, and in exchange `next build` doesn't need the API to be
// reachable. The benefit of the boundary is streaming, not prerendering.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body className="flex min-h-dvh flex-col">
        {/* PROTOTYPE (ux/calendar-layouts): header restyled to match variant B2's hierarchy. */}
        <header className="border-b">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4">
            {/* The city sits beside the wordmark, not in each page's title: the site is meant to run in
                more than one metro, so "which city am I in" belongs to the chrome. Plain text for now;
                a city chooser would replace it (backlog). Phones stack it under the name. */}
            <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
              <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] sm:text-lg">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[2px] bg-[oklch(0.5_0.19_25)] sm:size-3" />
                {SITE_NAME}
              </Link>
              <Suspense fallback={null}>
                <HeaderMetro />
              </Suspense>
            </div>
            <nav className="ml-auto flex gap-1 text-[13px] font-semibold uppercase tracking-[0.06em]">
              <Link href="/venues" className="px-2 py-1.5 underline-offset-4 hover:underline">
                Venues
              </Link>
              <Link href="/artists" className="px-2 py-1.5 underline-offset-4 hover:underline">
                Artists
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {children}
        </main>
        <footer className="border-t">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 text-sm text-muted-foreground">
            <Suspense fallback={<span aria-hidden="true">&nbsp;</span>}>
              <MetroName />
            </Suspense>
            <Link href="/health" className="hover:text-foreground">
              Status
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}

// The footer's metro name. An async Server Component of its own so the
// `await` is below the <Suspense> boundary, not in the layout body.
// Renders nothing visible if the API is unavailable (getMetroOrNull
// returns null): a missing label beats a broken footer.
async function MetroName() {
  const metro = await getMetroOrNull();
  return <span>{metro?.name}</span>;
}

// PROTOTYPE (ux/calendar-layouts): the metro beside the wordmark. Async and under its own <Suspense>, like
// <MetroName>, so the header streams before /metro answers; the shared cache() means no extra request.
// The divider is a border, not a "|" character, so a screen reader reads just the city name.
async function HeaderMetro() {
  const metro = await getMetroOrNull();
  if (!metro) return null;
  return (
    <span className="pl-[18px] text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:border-l sm:pl-3 sm:text-xs">
      {metro.name}
    </span>
  );
}
