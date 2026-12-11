/**
 * PROTOTYPE (ux/calendar-layouts): "scenes", a broad, general genre filter.
 *
 * Genre proper is a rabbit hole (artists, venues and fans all define it differently, and
 * subgenres never end). A scene is the coarse bucket a fan identifies with: "I go to punk and
 * hardcore shows". Eight buckets, multi-select, OR within the picker like venues and artists.
 *
 * Where tags would come from (none of this exists yet; see the write-up for Ari):
 *   - venues: a person tags each venue's usual scenes once, and its shows inherit them, the
 *     way shows already inherit a venue's ages, alcohol and seating
 *   - artists: tags with a stated source, later (Ari's EXT-3 keeps the agents from guessing)
 * A show's scenes are its venue's plus its artists'. A show matches if ANY of them matches,
 * and the row says why ("Punk & hardcore, via Dust Signals"), so a surprise result explains
 * itself.
 *
 * Here, the tags are MADE UP, for the +30 fake venues and artists only (seeded by id, so they
 * are stable). The real sample data has no tags, as real data wouldn't at first: that is what
 * the "untagged" handling is for. When a scene is picked, untagged shows are hidden by default
 * and the page says how many, with a way to include them (`?untagged=1`).
 */
import type { ShowSummary } from "@/lib/types";
import { showKind } from "./kinds";

export const SCENES = [
  { slug: "punk", label: "Punk & hardcore" },
  { slug: "metal", label: "Metal" },
  { slug: "indie", label: "Indie & rock" },
  { slug: "hiphop", label: "Hip-hop & R&B" },
  { slug: "jazz", label: "Jazz & blues" },
  { slug: "folk", label: "Folk & country" },
  { slug: "electronic", label: "Electronic & DJs" },
  { slug: "experimental", label: "Experimental" },
] as const;

export type SceneSlug = (typeof SCENES)[number]["slug"];
export const sceneLabel = (slug: SceneSlug) => SCENES.find((s) => s.slug === slug)!.label;

/** `?scene=` values, kept only if they are known scenes, de-duplicated, in the list's order. */
export function parseScenes(raw: string | string[] | undefined): SceneSlug[] {
  const given = new Set(raw === undefined ? [] : Array.isArray(raw) ? raw : [raw]);
  return SCENES.map((s) => s.slug).filter((slug) => given.has(slug));
}

// Made-up tags for fake ids (stress.ts: venues from 90000, artists from 95000). About a
// third of fake venues and a quarter of fake artists stay untagged, as real ones would.
// A multiplicative hash spreads consecutive ids across all eight scenes (simple `id * k mod 8`
// left most scenes with no venue or artist at all).
function fakeTags(id: number, untaggedEvery: number): SceneSlug[] {
  if (id < 90000 || id % untaggedEvery === 0) return [];
  const h = Math.imul(id, 2654435761) >>> 0;
  const a = SCENES[h % SCENES.length]!.slug;
  const b = SCENES[(h >>> 8) % SCENES.length]!.slug;
  return (h >>> 16) % 2 === 0 && a !== b ? [a, b] : [a];
}
const venueScenes = (venueId: number) => fakeTags(venueId, 3);
const artistScenes = (artistId: number) => fakeTags(artistId, 4);

/** Where a show's scene came from: its venue, or one of its artists. */
export type SceneMatch = { slug: SceneSlug; via: string };

export function showScenes(show: ShowSummary): SceneMatch[] {
  // A scene is a kind of MUSIC. Comedy and karaoke at a punk venue are not punk shows, so they
  // carry no scene: with a scene picked they count as untagged (kinds.ts).
  const kind = showKind(show);
  if (kind === "comedy" || kind === "karaoke") return [];
  const out: SceneMatch[] = venueScenes(show.venue.id).map((slug) => ({ slug, via: show.venue.name }));
  for (const e of show.lineup) for (const slug of artistScenes(e.artist.id)) out.push({ slug, via: e.artist.name });
  return out;
}

/** The first reason a show matches the picked scenes, or null. */
export function sceneMatch(show: ShowSummary, picked: SceneSlug[]): SceneMatch | null {
  return showScenes(show).find((m) => picked.includes(m.slug)) ?? null;
}

/**
 * The scene filter: with nothing picked, every show. Otherwise the shows that match a picked
 * scene, plus (with `includeUntagged`) the shows that have no tags at all.
 */
export function filterByScene(shows: ShowSummary[], picked: SceneSlug[], includeUntagged: boolean) {
  if (picked.length === 0) return shows;
  return shows.filter((s) => sceneMatch(s, picked) !== null || (includeUntagged && showScenes(s).length === 0));
}

export const isUntagged = (s: ShowSummary) => showScenes(s).length === 0;

/** The picker's options with show counts, in the same shape as the venue and artist facets (facets.ts). */
export function sceneFacet(shows: ShowSummary[], picked: SceneSlug[]) {
  return SCENES.map((scene, i) => {
    const count = shows.filter((s) => showScenes(s).some((m) => m.slug === scene.slug)).length;
    return { id: i + 1, slug: scene.slug, name: scene.label, count, selectable: count > 0 || picked.includes(scene.slug) };
  }).sort((a, b) => Number(b.count > 0) - Number(a.count > 0));
}
