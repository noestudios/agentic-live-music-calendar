# Design exploration: calendar layouts

**This branch is a design exploration. It is not a proposal to merge, and none of it is meant
for `main` as it stands.** It lives on a fork so the ideas can be run and clicked through.
Anything worth keeping would be rebuilt properly, against a requirement Ari has worded and a
milestone plan, in the project's normal way.

It went through none of the project's process on purpose: no plan file, no plan or code
review, no `TODO(Ari)` gaps.

## What it explores

How the calendar holds up as the number of venues grows, and what a listing looks like when
it is not an ordinary music bill.

- **Five layouts** for the home calendar, switched from a floating bar at the bottom of the
  page: Current (the shipped grid), A (wrapping grid), B (agenda list), B2 (agenda with a day
  strip, filters and a headline) and C (the grid with scroll cues).
- **Three data sizes**, on the same bar: Real (whatever the API returns), +30 (adds 30
  made-up venues, a Twin Cities beta) and +200 (adds about 220 more, a big metro).
- **B2 only:** a Type filter (music, open mic and jam, comedy, karaoke), a Scene filter, time
  as navigation instead of a month picker, a night page with flyers, and restyled show, venue
  and artist pages.
- **Listings with no named artist** ("Soul Night") and **listings that are not music**, shown
  with their own name and a visible type label in every layout.

## Run it

```
make dev
```

Then open <http://localhost:3000/?layout=agenda2&stress=2> (B2 at the +200 size). `layout` is
`current`, `wrap`, `agenda`, `agenda2` or `scroll`; `stress` is `0`, `1` (+30) or `2` (+200).
The bar sets the same two choices as cookies, so they survive a filter change.

## What is made up

All of it is generated in the Next.js app and never touches the API or the database.

- The +30 and +200 venues, artists and shows (`stress.ts`), and their detail pages
  (`fake-records.ts`). A fake page says so in a banner.
- Scene tags (`scenes.ts`) and event types and night titles (`kinds.ts`). The API has no
  `kind`, `title` or scene field, so real shows are always untagged music.

## What it touches outside this folder

Kept as small as possible, and each change is marked `PROTOTYPE` in a comment:

- `app/page.tsx` and the four detail routes read the layout and data-size choice.
- `app/_components/calendar-results.tsx` picks the layout.
- `app/layout.tsx`, `app/_components/filter-header.tsx` and `app/globals.css` carry styling
  changes (the restyle, and the city name in the site header).
- `app/_components/show-block.tsx` prints a night's own name when it has no artist.

## Known gaps

- `make check` passes up to the Playwright suite, which was **not run** (no test browser on
  the machine this was built on). The accessibility baseline has not been checked against
  these layouts.
- At +200 the four-week home page is 7 to 11 MB of HTML. That is a finding, not a bug: the
  default window is too long for a big metro.
- The headline in B2 says "shows" even when the list is filtered to comedy or open mics.
- Several choices here depart from current requirements (CAL-3's month picker, CAL-5's
  links, CAL-7's deferred filters). Those are Ari's to keep or change.

## Round two: Ari's notes of December 11, 2026

Ari's three points on the first round, and what changed for each. All of it is in layouts A, B2 and C.

- **Most shows state no time.** The made-up shows used to have a time seven times in eight; now
  about a third do (`TIMED_PERCENT` in `stress.ts`). B2 no longer groups a night under a time
  gutter. Rows are in venue order and a time is printed inside the row only when there is one.
- **Venue order without a fixed winner.** Plain A to Z puts the same venues first every night.
  `venue-order.ts` keeps the list alphabetical but starts it at a different letter each night
  and wraps around, and B2 says so above each night's list. The shipped grid and layout B are
  unchanged.
- **Posters, small.** `poster-links.ts` links to 180 real pictures on four venues' own sites
  (portrait, square, wide, and plain press photos), each with a small version for the thumbnail.
  They are stand-ins: most listings (85%) get one by a hash of the show id, and none belongs
  to the listing it sits on. Nothing is copied into the repo. The square crop is a button that
  opens the whole poster (`poster-peek.tsx`), on the calendar and on the show's own page. The
  links will go stale.
- **Phones: a list of days.** `day-fold.tsx` folds each day to its date and show count on a
  phone, with today open. Wider screens are unchanged. Layout C stacks its venues in one column
  on a phone, so nothing scrolls sideways there.

- **Lighter pages.** A busy night shows its first few shows or venues and links to the night's
  own page for the rest. Before, the rest were sent and hidden, which made the big-metro
  calendar 15 MB. Poster thumbnails use the venue's own small file where it has one.

Known gaps in this round: a folded day's first few rows are still in the page on a phone; the
"Open night" link moved out of the date band into the day's content; and there is no switch back
to the mostly-timed data, though the Real setting still has 22 of its 25 shows timed.

## Round three: Ari's notes of December 15, 2026

- **Plain A to Z.** The rotating start letter is gone: Ari found it hard to tell how the list
  was organized. Venues are A to Z ignoring a leading "The", as crawlspace's daily list is
  (`venue-order.ts`, which records why the rotation was dropped).
- **Venue first in B2.** Each venue is named once per night with its shows under it, so a
  venue with two shows reads as one place with two shows (`VenueGroup` in `agenda-plus.tsx`).
- **One link per show, everywhere.** A and C now use B2's rows inside their venue cards. The
  only thing to press in a night's list is a show; the show page links on to the venue and the
  artists. Venue names on the calendar are headings. This departs from CAL-5, which is Ari's
  to reword. `show-block.tsx` no longer carries a poster.
- **A busy night opens in place.** "All N venues" in A and B2 reloads the calendar with that
  one night in full (`?open=YYYY-MM-DD`, `expand.ts`) instead of going to the night page. One
  night at a time, so the page stays light. C still links to the night page.
- **Layout B is removed.** It was the plain time-sorted list that B2 replaced, and having both
  in the switcher caused confusion. B2 keeps its name.

## After the call of December 17, 2026

Ari chose B2. The other layouts stay in the switcher for reference.

- **Posters go by venue** (`posters.ts`). Some venues nearly always have one, some sometimes, some
  never, so about half of listings have none. Before, 85% of all listings had one, which hid what
  a venue with no posters looks like.
- **Venue and artist pages at three levels** (`fake-records.ts`). Ari expects to fill in
  Minneapolis by hand and leave other metros to their users, so pages will range from complete
  to bare. The made-up venues and artists are now about one third full, one third partial (an
  address, or a hometown or website) and one third a name only. Try `/venue/90001` (full),
  `/venue/90000` (partial), `/venue/90002` (empty), and `/artist/95000`, `/artist/95002`,
  `/artist/95001`, each with `?layout=agenda2&stress=1`.
  Everything invented is plainly fake: example.com sites and mail, 555-01xx phone numbers,
  streets called Sample, Example and Placeholder (several made-up venues borrow a real room's
  name). A full artist's picture is a stand-in poster, not that artist. Records the API returns
  are left as they are: in the sample world only Charlie Parr and Zhora Darling have details.

