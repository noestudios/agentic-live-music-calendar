/**
 * PROTOTYPE · the small poster on a listing, for the shows that have one (posters.ts).
 *
 * Server Component: it picks the poster, renders both sizes of it through RemoteImage, and
 * hands them to PosterPeek, the client part that opens the pop-up. A show with no poster
 * renders nothing at all here: at this size a generated flyer would only repeat the text
 * beside it, so most listings stay text-only and a poster means the venue made one.
 */
import { RemoteImage } from "@/app/_components/remote-image";
import { orderedLineup } from "@/lib/show-format";
import type { ShowSummary } from "@/lib/types";
import { showHeading } from "./kinds";
import { PosterPeek } from "./poster-peek";
import { posterFor } from "./posters";

// `large` is the show page's own square: big enough to need the full picture, and already on
// the show's page, so the pop-up carries no link back to it.
export function PosterThumb({ show, className, large = false }: { show: ShowSummary; className?: string; large?: boolean }) {
  const poster = posterFor(show);
  if (!poster) return null;
  const names = showHeading(show, orderedLineup(show.lineup).map((e) => e.artist.name)).heading;
  const what = `${names.join(", ") || "Show"} at ${show.venue.name}`;
  return (
    <PosterPeek
      label={`View poster: ${what}`}
      caption={what}
      note={poster.from ? `Stand-in poster from ${poster.from}'s site. It is not for this listing, which is sample data.` : null}
      href={large ? undefined : `/show/${show.id}`}
      className={className}
      // `object-cover` is the square crop. The button's label names the picture, so the
      // thumbnail's own alt is empty and a screen reader hears it once.
      thumb={<RemoteImage src={large ? poster.url : poster.thumb} alt="" className="absolute inset-0 size-full max-h-none rounded-none border-0 object-cover" />}
      full={<RemoteImage src={poster.url} alt={poster.from ? `A poster from ${poster.from}` : `Poster for ${what}`} className="max-h-[70dvh] rounded-none border-0" />}
    />
  );
}
