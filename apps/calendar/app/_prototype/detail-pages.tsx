/**
 * PROTOTYPE (ux/calendar-layouts), variant B2: the show, venue and artist pages in the
 * same design as the B2 calendar and night page.
 *
 * Ari's pages (app/show, app/venue, app/artist) still fetch the data, build the metadata and
 * emit the JSON-LD. When B2 is chosen, they hand the data to one of these components to
 * draw. These are pure Server Components: no fetching here, so the request flow and its
 * reasoning stay in his files.
 *
 * Reading order:
 *   shared pieces   Eyebrow, buttons, Facts/Fact (label/value list), ShowsByDate (the
 *                   list of shows used on the venue and artist pages), RangeNav (the venue
 *                   calendar's Earlier/Later, restyled from WindowNav)
 *   ShowView        the show page: the destination of every show row now (one link per show)
 *   VenueView       the venue page: its shows first, the facts beside them
 *   ArtistView      the artist page: upcoming shows first, the facts beside them
 *
 * The design rules are the B2 ones (Chase Bliss-inspired, see globals.css):
 *   - square controls; 2px corners only on pictures (flyers, photos, venue marks)
 *   - color only in pictures and the "tonight" signal; gray surfaces everywhere else
 *   - two weights (normal, semibold), small uppercase tracked labels, generous spacing
 */
import { Temporal } from "@js-temporal/polyfill";
import Link from "next/link";
import type { ReactNode } from "react";
import { RemoteImage } from "@/app/_components/remote-image";
import { windowHref, windowNavLinks } from "@/lib/calendar-window";
import { formatClockTime, formatDayHeadingWithYear, formatShowTime } from "@/lib/dates";
import {
  AGE_LABELS,
  alcoholLabel,
  ARTIST_FORMAT_LABELS,
  httpUrlOrNull,
  mapsUrl,
  REPERTOIRE_LABELS,
  SEATING_LABELS,
  SETTING_LABELS,
  VENUE_TYPE_LABELS,
} from "@/lib/detail-format";
import { buildCalendarHref } from "@/lib/calendar-href";
import { formatAdmission, orderedLineup } from "@/lib/show-format";
import type { ArtistDetail, ShowDetail, ShowSummary, VenueDetail } from "@/lib/types";
import { ACCENT_TEXT, ShowRow } from "./agenda-plus";
import { showHeading } from "./kinds";
import { FlyerArt, usableImage } from "./poster-tile";
import { PosterThumb } from "./poster-thumb";
import { posterFor } from "./posters";
import { VenueMark } from "./venue-mark";

// ---- shared pieces --------------------------------------------------------------------

const EYEBROW = "text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const H1 = "mt-1 text-3xl font-semibold tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-4xl";
const H2 = "text-xl font-semibold";
// The outlined square button used across B2 (night nav, Open night).
const BUTTON =
  "relative inline-flex min-h-9 items-center justify-center whitespace-nowrap border border-foreground px-3 text-xs font-semibold uppercase tracking-[0.06em] hover:bg-foreground hover:text-background";
const TEXT_LINK = "underline underline-offset-4 hover:text-foreground";

// A label/value list. Each row is a <div> holding a <dt> and a <dd> (valid inside a <dl>),
// so each row can carry its own rule line. `min-w-0` + `overflow-wrap:anywhere` on values:
// they include scraped URLs and email addresses that otherwise widen the page on a phone
// (the same fix as Ari's DetailRow).
function Facts({ children }: { children: ReactNode }) {
  return <dl className="border-t text-sm">{children}</dl>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-x-4 border-b py-2.5">
      <dt className="pt-px text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

// An external link that says it leaves the site. The arrow is decorative; the hidden text
// tells a screen reader the same thing.
function OutLink({ href, children, className = TEXT_LINK }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} className={className} rel="noopener">
      {children}
      {/* A margin, not a space: inside the inline-flex buttons a leading space is dropped. */}
      <span aria-hidden="true" className="ml-1">↗</span>
      <span className="sr-only"> (another site)</span>
    </a>
  );
}

// A URL shown as its host ("firstavenue.com"), which is what a reader recognizes; the full
// URL is still the link's target.
function hostOf(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

// A picture from the API (venue or artist photo), when there is a usable one. Same frame as
// the flyers: square-ish, 2px corners, gray behind.
function Photo({ src, alt }: { src: string | null | undefined; alt: string }) {
  const image = usableImage(src);
  if (!image) return null;
  return (
    <div className="mb-6 overflow-hidden rounded-[2px] bg-muted">
      <RemoteImage src={image} alt={alt} className="max-h-none w-full rounded-none border-0 object-cover" />
    </div>
  );
}

// Shows grouped under their date: the list on the venue and artist pages. The date sits in
// a left column, like the time column on the calendar; each show is a ShowRow (one link to
// the show), with its time printed because the left column now holds the date. The year is
// shown only when it isn't this year. Shows arrive in night order and keep it.
function ShowsByDate({
  shows,
  today,
  withVenue,
}: {
  shows: ShowSummary[];
  today: string | null;
  withVenue: boolean;
}) {
  const groups: { date: string; shows: ShowSummary[] }[] = [];
  for (const s of shows) {
    const last = groups.at(-1);
    if (last?.date === s.date) last.shows.push(s);
    else groups.push({ date: s.date, shows: [s] });
  }
  const thisYear = today ? Temporal.PlainDate.from(today).year : null;

  return (
    <ol className="border-t">
      {groups.map((g) => {
        const d = Temporal.PlainDate.from(g.date);
        const isToday = g.date === today;
        return (
          <li key={g.date} className="grid grid-cols-[4.75rem_1fr] gap-x-3 border-b sm:grid-cols-[6rem_1fr]">
            <p className="pt-3">
              <span className={`block text-xs font-semibold uppercase tracking-[0.06em] ${isToday ? ACCENT_TEXT : "text-muted-foreground"}`}>
                {isToday ? "Tonight" : d.toLocaleString("en-US", { weekday: "short" })}
              </span>
              <span className="block text-lg font-semibold leading-tight">
                {d.toLocaleString("en-US", { month: "short", day: "numeric" })}
              </span>
              {thisYear !== null && d.year !== thisYear && (
                <span className="block text-xs text-muted-foreground">{d.year}</span>
              )}
            </p>
            <ul className="divide-y divide-border/40">
              {g.shows.map((s) => (
                <ShowRow key={s.id} show={s} withTime withVenue={withVenue} />
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

// The venue calendar's paging, restyled. The links and their rules are Ari's
// (lib/calendar-window.ts, B4-D1): computed from the range the SERVER served, nofollow on
// Earlier/Later, and "Back to upcoming" only when the window was moved.
function RangeNav({ path, start, end, isDefault }: { path: string; start: string; end: string; isDefault: boolean }) {
  const { earlier, later } = windowNavLinks(path, start, end);
  return (
    <nav aria-label="Shows by date range" className="mt-4 flex flex-wrap items-center gap-2">
      {earlier && (
        <Link className={BUTTON} href={earlier} rel="nofollow">
          ‹ Earlier
        </Link>
      )}
      {later && (
        <Link className={BUTTON} href={later} rel="nofollow">
          Later ›
        </Link>
      )}
      {!isDefault && (
        <Link className={`${TEXT_LINK} ml-1 text-xs font-semibold uppercase tracking-[0.06em]`} href={windowHref(path, null)}>
          Back to upcoming
        </Link>
      )}
      <p className="w-full text-sm text-muted-foreground sm:ml-auto sm:w-auto">
        {formatDayHeadingWithYear(start)} – {formatDayHeadingWithYear(end)}
      </p>
    </nav>
  );
}

// The page's top: eyebrow, title, a line under it, and its actions. One shape for all
// three pages, so moving between them feels like one site.
function PageHead({
  eyebrow,
  title,
  mark,
  sub,
  actions,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  mark?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header>
      <p className={EYEBROW}>{eyebrow}</p>
      <h1 className={`${H1} ${mark ? "flex items-center gap-3" : ""}`}>
        {mark}
        <span className="min-w-0">{title}</span>
      </h1>
      {sub && <div className="mt-2 text-sm text-muted-foreground">{sub}</div>}
      {actions && <div className="mt-6 flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// ---- the show page --------------------------------------------------------------------

// Every show row now links here, so this page has to answer "do I want to go, and how?":
// who (lineup, each linking to the artist), when, where (venue link, map), what it costs,
// and the venue's own listing (where tickets usually are). The flyer is the show's picture.
export function ShowView({ show, venue, today }: { show: ShowDetail; venue: VenueDetail | null; today: string | null }) {
  const lineup = orderedLineup(show.lineup);
  const names = lineup.map((e) => e.artist.name);
  // A night with its own name ("Soul Night", "Open Mic") is titled by it; the kind is said
  // above the title when it is not music, and the lineup section becomes "Hosted by" (kinds.ts).
  const { heading, hosts, tag, noActs } = showHeading(show, names);
  const start = formatShowTime(show.date, show.start_time);
  const end = show.end_time ? formatClockTime(show.end_time) : null;
  const admission = formatAdmission(show);
  const source = httpUrlOrNull(show.original_url);
  const date = Temporal.PlainDate.from(show.date);
  const isToday = show.date === today;
  const isPast = today !== null && show.date < today;
  // "Not stated" is shown as such, never as a made-up midnight (Ari's rule, kept).
  const when = `${start ?? (end ? "Start time not listed" : "Time not listed")}${end ? ` – ${end}` : ""}`;

  return (
    <article>
      <PageHead
        eyebrow={
          <>
            {tag && <>{tag} · </>}
            {isToday ? <span className={ACCENT_TEXT}>Tonight</span> : formatDayHeadingWithYear(show.date)}
            {start && <> · {start}</>}
            {isPast && " · Past show"}
          </>
        }
        title={heading.length > 0 ? heading.join(" · ") : "Live music"}
        sub={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <VenueMark venue={show.venue} />
            <Link className="font-semibold text-foreground underline-offset-4 hover:underline" href={`/venue/${show.venue.id}`}>
              {show.venue.name}
            </Link>
            {venue?.address && (
              <>
                <span aria-hidden="true">·</span>
                <OutLink href={mapsUrl(venue.address)}>{venue.address}</OutLink>
              </>
            )}
          </span>
        }
        actions={
          <>
            {/* The venue's own listing is where tickets usually are: the page's one filled button. */}
            {source && (
              <OutLink href={source} className={`${BUTTON} bg-foreground text-background hover:opacity-90`}>
                Venue listing
              </OutLink>
            )}
            <Link className={BUTTON} href={`/day/${show.date}`}>
              {isToday ? "Everything tonight" : `Everything on ${date.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric" })}`} ›
            </Link>
            <Link className={`${TEXT_LINK} ml-auto text-xs font-semibold uppercase tracking-[0.06em]`} href={`/#day-${show.date}`}>
              Back to calendar
            </Link>
          </>
        }
      />

      <div className="mt-12 grid gap-10 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-12">
        {/* Smaller on phones, so the lineup isn't pushed below the fold by a full-width square. */}
        <div className="max-w-48 sm:max-w-80">
          {/* With a poster (posters.ts), the square is a button that opens the whole poster,
              as on the calendar. Without one, the generated flyer stands in and opens nothing. */}
          {posterFor(show) ? (
            <PosterThumb show={show} large className="aspect-square w-full" />
          ) : (
            <FlyerArt show={show} alt={`Poster for ${heading.join(", ") || show.venue.name}`} />
          )}
        </div>

        <div className="min-w-0">
          {/* Said plainly, so an empty lineup reads as what the venue posted and not as a gap in the calendar. */}
          {noActs && <p className="mb-8 text-muted-foreground">The venue&apos;s listing names no acts for this night.</p>}
          {lineup.length > 0 && (
            <section aria-labelledby="lineup">
              <h2 id="lineup" className={`${H2} border-b-2 border-foreground pb-2`}>
                {hosts.length > 0 ? "Hosted by" : "Lineup"}
              </h2>
              <ol>
                {lineup.map((entry) => (
                  <li key={entry.artist.id} className="border-b border-border/60">
                    <Link
                      href={`/artist/${entry.artist.id}`}
                      className="group -mx-2 flex items-center gap-3 px-2 py-3 hover:bg-muted"
                    >
                      <span className="min-w-0 flex-1 font-semibold underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
                        {entry.artist.name}
                      </span>
                      {/* A per-act time only means something on a multi-act bill (Ari's rule). */}
                      {entry.start_time && lineup.length > 1 && (
                        <span className="text-sm tabular-nums text-muted-foreground">{formatClockTime(entry.start_time)}</span>
                      )}
                      <span aria-hidden="true" className="text-lg leading-none text-muted-foreground group-hover:text-foreground">
                        ›
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="details" className="mt-12">
            <h2 id="details" className={`${H2} mb-3`}>
              Details
            </h2>
            <Facts>
              <Fact label="When">
                {formatDayHeadingWithYear(show.date)}, {when}
              </Fact>
              <Fact label="Where">
                <Link className={TEXT_LINK} href={`/venue/${show.venue.id}`}>
                  {show.venue.name}
                </Link>
                {venue?.address && <span className="block text-muted-foreground">{venue.address}</span>}
              </Fact>
              {/* Nothing at all when the listing didn't say what it costs: not the same as free. */}
              {admission && <Fact label="Admission">{admission}</Fact>}
              {show.age_restriction && <Fact label="Ages">{AGE_LABELS[show.age_restriction]}</Fact>}
              {show.serves_alcohol != null && <Fact label="Alcohol">{alcoholLabel(show.serves_alcohol)}</Fact>}
              {show.setting && <Fact label="Setting">{SETTING_LABELS[show.setting]}</Fact>}
              {show.seating && <Fact label="Seating">{SEATING_LABELS[show.seating]}</Fact>}
              {show.event && <Fact label="Event">{show.event.name}</Fact>}
              {/* Where the listing came from: making the agent's work visible to the reader. */}
              {source && (
                <Fact label="Source">
                  <OutLink href={source}>{hostOf(source)}</OutLink>
                </Fact>
              )}
            </Facts>
          </section>
        </div>
      </div>
    </article>
  );
}

// ---- the venue page -------------------------------------------------------------------

// The shows come first (that is why someone opens a venue), the venue's facts beside them
// on a wide screen and after them on a phone.
export function VenueView({
  venue,
  shows,
  start,
  end,
  isDefault,
  today,
}: {
  venue: VenueDetail;
  shows: ShowSummary[];
  start: string;
  end: string;
  isDefault: boolean;
  today: string | null;
}) {
  const website = httpUrlOrNull(venue.website);
  const calendarUrl = httpUrlOrNull(venue.calendar_url);
  const type = venue.venue_type ? VENUE_TYPE_LABELS[venue.venue_type] : null;
  // No "About" column at all when there is nothing to put in it (a sparse listing, or a made-up
  // venue): an empty heading reads as a broken page. The artist page does the same.
  const hasFacts = Boolean(
    venue.address || type || venue.age_restriction || venue.serves_alcohol != null || venue.setting ||
      venue.seating || venue.phone_numbers?.length || venue.emails?.length || website || calendarUrl ||
      usableImage(venue.photo_url),
  );

  return (
    <article>
      <PageHead
        eyebrow={<>Venue{type && <> · {type}</>}</>}
        mark={<VenueMark venue={venue} size="lg" />}
        title={venue.name}
        sub={venue.address && <OutLink href={mapsUrl(venue.address)}>{venue.address}</OutLink>}
        actions={
          <>
            {/* The requirement (B4): anything beyond paging this calendar happens on the calendar. */}
            <Link className={BUTTON} href={buildCalendarHref({ venueIds: [venue.id], artistIds: [], month: null })}>
              Show in calendar ›
            </Link>
            {website && (
              <OutLink href={website} className={BUTTON}>
                Website
              </OutLink>
            )}
          </>
        }
      />

      <div className={`mt-12 grid gap-12 ${hasFacts ? "md:grid-cols-[1fr_18rem]" : ""}`}>
        <section aria-labelledby="shows" className="min-w-0">
          <h2 id="shows" className={H2}>
            Shows
          </h2>
          <RangeNav path={`/venue/${venue.id}`} start={start} end={end} isDefault={isDefault} />
          <div className="mt-6">
            {shows.length === 0 ? (
              <p className="border-t pt-6 text-sm text-muted-foreground">No shows listed for these dates.</p>
            ) : (
              <ShowsByDate shows={shows} today={today} withVenue={false} />
            )}
          </div>
        </section>

        {hasFacts && (
          <aside aria-labelledby="about">
            <h2 id="about" className={`${H2} mb-3`}>
              About
            </h2>
            <Photo src={venue.photo_url} alt={`Photo of ${venue.name}`} />
            <Facts>
              {venue.address && (
                <Fact label="Address">
                  <OutLink href={mapsUrl(venue.address)}>{venue.address}</OutLink>
                </Fact>
              )}
              {type && <Fact label="Type">{type}</Fact>}
              {venue.age_restriction && <Fact label="Ages">{AGE_LABELS[venue.age_restriction]}</Fact>}
              {venue.serves_alcohol != null && <Fact label="Alcohol">{alcoholLabel(venue.serves_alcohol)}</Fact>}
              {venue.setting && <Fact label="Setting">{SETTING_LABELS[venue.setting]}</Fact>}
              {venue.seating && <Fact label="Seating">{SEATING_LABELS[venue.seating]}</Fact>}
              {venue.phone_numbers && venue.phone_numbers.length > 0 && (
                <Fact label="Phone">
                  {venue.phone_numbers.map((phone, i) => (
                    <a key={`${i}:${phone}`} className={`${TEXT_LINK} block`} href={`tel:${phone}`}>
                      {phone}
                    </a>
                  ))}
                </Fact>
              )}
              {venue.emails && venue.emails.length > 0 && (
                <Fact label="Email">
                  {venue.emails.map((email, i) => (
                    <a key={`${i}:${email}`} className={`${TEXT_LINK} block`} href={`mailto:${email}`}>
                      {email}
                    </a>
                  ))}
                </Fact>
              )}
              {website && (
                <Fact label="Website">
                  <OutLink href={website}>{hostOf(website)}</OutLink>
                </Fact>
              )}
              {/* The page the agent reads: shown so readers can check the source themselves. */}
              {calendarUrl && (
                <Fact label="Calendar">
                  <OutLink href={calendarUrl}>{hostOf(calendarUrl)}</OutLink>
                </Fact>
              )}
            </Facts>
          </aside>
        )}
      </div>
    </article>
  );
}

// ---- the artist page ------------------------------------------------------------------

export function ArtistView({
  artist,
  shows,
  start,
  today,
}: {
  artist: ArtistDetail;
  shows: ShowSummary[];
  start: string;
  today: string | null;
}) {
  const website = httpUrlOrNull(artist.website);
  const format = artist.format ? ARTIST_FORMAT_LABELS[artist.format] : null;
  const repertoire = artist.repertoire ? REPERTOIRE_LABELS[artist.repertoire] : null;
  const hasFacts = Boolean(artist.hometown || format || repertoire || website || usableImage(artist.photo_url));

  return (
    <article>
      <PageHead
        eyebrow={<>Artist{artist.hometown && <> · {artist.hometown}</>}</>}
        title={artist.name}
        sub={[format, repertoire].filter(Boolean).join(" · ") || undefined}
        actions={
          <>
            <Link className={BUTTON} href={buildCalendarHref({ venueIds: [], artistIds: [artist.id], month: null })}>
              Show in calendar ›
            </Link>
            {website && (
              <OutLink href={website} className={BUTTON}>
                Website
              </OutLink>
            )}
          </>
        }
      />

      <div className={`mt-12 grid gap-12 ${hasFacts ? "md:grid-cols-[1fr_18rem]" : ""}`}>
        <section aria-labelledby="upcoming" className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="upcoming" className={H2}>
              Upcoming shows
            </h2>
            {/* The SERVER's "today": "the server owns now" made visible (Ari's rule, kept). */}
            {shows.length > 0 && (
              <p className="text-sm text-muted-foreground">From {formatDayHeadingWithYear(start)} on</p>
            )}
          </div>
          <div className="mt-4">
            {shows.length === 0 ? (
              <p className="border-t pt-6 text-sm text-muted-foreground">No upcoming shows listed.</p>
            ) : (
              <ShowsByDate shows={shows} today={today} withVenue />
            )}
          </div>
        </section>

        {hasFacts && (
          <aside aria-labelledby="about">
            <h2 id="about" className={`${H2} mb-3`}>
              About
            </h2>
            <Photo src={artist.photo_url} alt={`Photo of ${artist.name}`} />
            <Facts>
              {artist.hometown && <Fact label="Hometown">{artist.hometown}</Fact>}
              {format && <Fact label="Format">{format}</Fact>}
              {repertoire && <Fact label="Repertoire">{repertoire}</Fact>}
              {website && (
                <Fact label="Website">
                  <OutLink href={website}>{hostOf(website)}</OutLink>
                </Fact>
              )}
            </Facts>
          </aside>
        )}
      </div>
    </article>
  );
}

// ---- made-up records ------------------------------------------------------------------

/**
 * Says plainly that a page is built from the +30 study's made-up data (fake-records.ts), so
 * nobody reviewing the prototype mistakes an empty address or a missing website for a real gap.
 */
export function FakeNote({ kind }: { kind: "show" | "venue" | "artist" }) {
  return (
    <p className="mb-8 border border-dashed px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
      Made-up {kind} from the fake-venue study · not real data
      {kind !== "show" && " · any details are invented and any picture is a stand-in"}
    </p>
  );
}
