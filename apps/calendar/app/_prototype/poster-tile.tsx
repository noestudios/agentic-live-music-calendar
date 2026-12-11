/**
 * PROTOTYPE · a show as a square poster tile, the format venues and artists
 * already make for Instagram (a flyer, a collage, a photo with text on it).
 *
 * With a usable `image_url`, the poster itself fills the square, through the
 * app's one remote-image component (RemoteImage: http(s) only, no-referrer,
 * lazy). Without one, a generated flyer stands in: the venue's color, the lineup
 * set large, venue and time small. Every show has a tile, and a real poster
 * simply replaces the generated one.
 *
 * The sample data's two poster URLs point at example.com and don't load, so
 * this prototype treats example.com as "no image" to show the fallback.
 */
import Link from "next/link";
import { RemoteImage } from "@/app/_components/remote-image";
import { formatShowTime } from "@/lib/dates";
import { orderedLineup } from "@/lib/show-format";
import { showHeading } from "./kinds";
import type { ShowSummary } from "@/lib/types";
import { markColor, VenueMark } from "./venue-mark";
import { posterFor, usableImage } from "./posters";

// detail-pages.tsx imports this from here.
export { usableImage };


export function PosterTile({ show }: { show: ShowSummary }) {
  // The night's own name stands in when no artist is named (kinds.ts).
  const names = showHeading(show, orderedLineup(show.lineup).map((e) => e.artist.name)).heading;
  const time = formatShowTime(show.date, show.start_time);
  const label = `${names.join(", ")} at ${show.venue.name}${time ? `, ${time}` : ""}`;

  return (
    <Link href={`/show/${show.id}`} className="group block" aria-label={label}>
      <FlyerArt show={show} standIn />
      {/* Caption: kept short; the tile is a visual way in, not the full listing. */}
      <p aria-hidden="true" className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <VenueMark venue={show.venue} />
        <span className="truncate">{show.venue.name}</span>
      </p>
    </Link>
  );
}

// The square itself: the show's poster when it has a usable one, otherwise a generated flyer
// in the venue's color. Used inside PosterTile's link, and on its own on the show page, where
// it is the show's picture rather than a way in (so: no link, no hover ring).
// `standIn` (the night page's tiles) also allows a stand-in poster from posters.ts; the show
// page leaves it off, because there the picture is presented as the show's own.
export function FlyerArt({ show, alt, standIn = false }: { show: ShowSummary; alt?: string; standIn?: boolean }) {
  const { heading: names, tag } = showHeading(show, orderedLineup(show.lineup).map((e) => e.artist.name));
  const time = formatShowTime(show.date, show.start_time);
  const image = standIn ? (posterFor(show)?.url ?? null) : usableImage(show.image_url);
  return (
    <div className="relative aspect-square overflow-hidden rounded-[2px] bg-muted">
      {image ? (
        <RemoteImage
          src={image}
          alt={alt ?? ""}
          className="absolute inset-0 size-full max-h-none rounded-none border-0 object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          style={{ backgroundColor: markColor(show.venue.id) }}
          className="flex size-full flex-col justify-between p-3 text-white"
        >
          <p className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
            {time ?? "Time TBA"}
            {tag && ` · ${tag}`}
          </p>
          <p className="line-clamp-4 text-lg font-black uppercase leading-[1.05] tracking-tight [overflow-wrap:anywhere] sm:text-xl">
            {names.join(" · ")}
          </p>
          <p className="truncate text-[11px] font-semibold opacity-90">{show.venue.name}</p>
        </div>
      )}
      <div className="absolute inset-0 rounded-[2px] ring-foreground ring-inset transition group-hover:ring-2 group-focus-visible:ring-2" />
    </div>
  );
}
