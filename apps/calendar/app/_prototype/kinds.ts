/**
 * PROTOTYPE (ux/calendar-layouts): what KIND of night a listing is, and listings with no
 * named artist.
 *
 * Ari, December 11, 2026: shows without a named artist are listed; open mics lean toward
 * being treated like any show; the site leans inclusive (comedy, perhaps karaoke) "as long
 * as we know they aren't music"; categories or tags for shows are under thought. So a listing
 * needs two things the API does not have yet:
 *
 *   - a kind, so a visitor can see and filter what is not music
 *   - a title of its own, for a night that has a name and no lineup ("Soul Night")
 *
 * Neither field exists (ShowSummary has no `kind` or `title`), so here both are MADE UP from
 * the show's id, for the fake shows of the stress study only (stress.ts). A real show is
 * always "music" with no title, as the sample data is. Seeded by id, so they are stable, and
 * a hash, not the generator's stream, so the +30 shows that stay music are unchanged.
 *
 * The four kinds are a starting guess, not a taxonomy: the question for Ari is whether kind
 * is one field with few values (this) or free tags.
 */
import type { ShowSummary } from "@/lib/types";

export const KINDS = [
  { slug: "music", label: "Music", plural: "music" },
  { slug: "open-mic", label: "Open mic & jam", plural: "open mics and jams" },
  { slug: "comedy", label: "Comedy", plural: "comedy" },
  { slug: "karaoke", label: "Karaoke", plural: "karaoke" },
] as const;

export type KindSlug = (typeof KINDS)[number]["slug"];
export const kindLabel = (slug: KindSlug) => KINDS.find((k) => k.slug === slug)!.label;

/** `?kind=` values, kept only if they are known kinds, de-duplicated, in the list's order. */
export function parseKinds(raw: string | string[] | undefined): KindSlug[] {
  const given = new Set(raw === undefined ? [] : Array.isArray(raw) ? raw : [raw]);
  return KINDS.map((k) => k.slug).filter((slug) => given.has(slug));
}

const NIGHT_TITLES = ["Soul Night", "Vinyl Night", "Latin Dance Night", "Goth Night", "80s Dance Party", "House Sessions", "Honky-Tonk Night", "Reggae Night"];
const OPEN_MIC_TITLES = ["Open Mic", "Songwriter Open Mic", "Blues Jam", "Bluegrass Jam", "Jazz Jam Session"];
const COMEDY_TITLES = ["Comedy Night", "Stand-Up Showcase", "Improv Night"];
const KARAOKE_TITLES = ["Karaoke", "Live Band Karaoke"];

// Fake show ids are dayNumber * 1000 + n (stress.ts), so far above any real id.
const FIRST_FAKE_SHOW_ID = 100_000_000;

export type ShowFacts = {
  kind: KindSlug;
  /** The night's own name, when it has one. */
  title: string | null;
  /** How many of the generated lineup to keep: all of it, a host only, or nobody. */
  acts: "all" | "host" | "none";
};

const MUSIC: ShowFacts = { kind: "music", title: null, acts: "all" };

/**
 * The made-up facts for a show id. About 70% of fake shows stay ordinary music bills; the
 * rest are a named music night with no artist (10%), an open mic or jam (9%, half with a
 * named host, who counts as an act: Ari's EXT-2), comedy (6%) and karaoke (5%).
 */
export function showFacts(id: number): ShowFacts {
  if (id < FIRST_FAKE_SHOW_ID) return MUSIC;
  const h = Math.imul(id, 2654435761) >>> 0;
  const roll = h % 100;
  const pick = (titles: string[]) => titles[(h >>> 8) % titles.length]!;
  if (roll < 70) return MUSIC;
  if (roll < 80) return { kind: "music", title: pick(NIGHT_TITLES), acts: "none" };
  if (roll < 89) return { kind: "open-mic", title: pick(OPEN_MIC_TITLES), acts: (h >>> 16) % 2 === 0 ? "host" : "none" };
  if (roll < 95) return { kind: "comedy", title: pick(COMEDY_TITLES), acts: "none" };
  return { kind: "karaoke", title: pick(KARAOKE_TITLES), acts: "none" };
}

export const showKind = (show: { id: number }) => showFacts(show.id).kind;
export const showTitle = (show: { id: number }) => showFacts(show.id).title;

/**
 * What a row prints for a show, so every layout says the same thing:
 *   - `heading`: the night's title, or else the artists' names
 *   - `hosts`: the artists when there is a title too ("Open Mic", hosted by Vera Lane)
 *   - `tag`: the kind, for anything that is not music; null for music
 *   - `noActs`: a music night with a name and no artist, said as such and not left blank
 */
export function showHeading(show: ShowSummary, names: string[]) {
  const { kind, title } = showFacts(show.id);
  return {
    heading: title ? [title] : names,
    hosts: title ? names : [],
    tag: kind === "music" ? null : kindLabel(kind),
    noActs: kind === "music" && title !== null && names.length === 0,
  };
}

/** The kind filter: with nothing picked, every show; otherwise the shows of a picked kind (OR). */
export function filterByKind<T extends { id: number }>(shows: T[], picked: KindSlug[]): T[] {
  return picked.length === 0 ? shows : shows.filter((s) => picked.includes(showKind(s)));
}

/** The picker's options with counts, in the shape of the other facets (facets.ts). */
export function kindFacet(shows: { id: number }[], picked: KindSlug[]) {
  return KINDS.map((kind, i) => {
    const count = shows.filter((s) => showKind(s) === kind.slug).length;
    return { id: i + 1, slug: kind.slug as string, name: kind.label as string, count, selectable: count > 0 || picked.includes(kind.slug) };
  });
}

/** "12 open mics and jams, 8 comedy, 5 karaoke": what in a list is not music, or "" if all of it is. */
export function notMusicSummary(shows: { id: number }[]): string {
  return KINDS.filter((k) => k.slug !== "music")
    .map((k) => ({ k, n: shows.filter((s) => showKind(s) === k.slug).length }))
    .filter(({ n }) => n > 0)
    .map(({ k, n }) => `${n} ${n === 1 && k.slug === "open-mic" ? "open mic or jam" : k.plural}`)
    .join(", ");
}
