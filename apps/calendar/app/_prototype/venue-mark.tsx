/**
 * PROTOTYPE · a venue's visual mark.
 *
 * The data has no venue logo yet (VenueDetail has `photo_url`, ShowSummary only
 * `{ id, name }`). Until a `logo_url` exists, a generated monogram stands in:
 * the venue's initials on a color picked from its id, so a venue looks the same
 * everywhere it appears. When logos arrive, this keeps working as the fallback.
 *
 * Decorative (aria-hidden): the venue's name is always printed next to it.
 */

// Eight dark-ish hues, each with white text at 4.5:1 or better.
const HUES = [25, 55, 145, 195, 240, 275, 310, 345];

export function markColor(id: number) {
  return `oklch(0.45 0.13 ${HUES[id % HUES.length]})`;
}

function initials(name: string) {
  const words = name
    .replace(/^the\s+/i, "")
    .split(/[\s&/-]+/)
    .filter((w) => /[a-z0-9]/i.test(w));
  const letters = words.length >= 2 ? words[0]![0]! + words[1]![0]! : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export function VenueMark({
  venue,
  size = "sm",
}: {
  venue: { id: number; name: string };
  size?: "sm" | "md" | "lg";
}) {
  const box = { sm: "size-5 text-[9px] rounded", md: "size-8 text-xs rounded-md", lg: "size-11 text-sm rounded-lg" }[size];
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: markColor(venue.id) }}
      className={`inline-flex shrink-0 items-center justify-center font-black tracking-tight text-white ${box}`}
    >
      {initials(venue.name)}
    </span>
  );
}
