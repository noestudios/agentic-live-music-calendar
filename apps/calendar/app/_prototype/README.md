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
