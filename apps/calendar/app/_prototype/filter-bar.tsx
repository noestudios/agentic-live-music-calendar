"use client";

/**
 * PROTOTYPE · B2's filter bar: the same filters as `FilterHeader`, restyled
 * into one compact panel so the calendar starts higher on the page.
 *
 *  - No "When" control: time is navigation, not a filter. The list is in date
 *    order with the date strip above it, and later dates and months are
 *    reached from the end of the list (more-dates.tsx). This departs from
 *    CAL-3's month drop-down, for Ari to weigh.
 *  - Type (kinds.ts), scenes (scenes.ts), venues and artists are the filters. Type comes
 *    first: music, an open mic, comedy or karaoke is the broadest question, then the scene. On phones they sit behind a "Filters"
 *    toggle that shows how many are active; from `md` up they are inline.
 *  - Labels become small eyebrows, so the controls carry the weight.
 *
 * Behavior is unchanged from FilterHeader: a selection pushes a new URL, the
 * server re-renders, and the URL stays the shareable filter state (NAV-3).
 * Only the open/closed state of the phone toggle is local, because it is a
 * view detail, not a filter.
 *
 * Progressive filtering: each picker's options arrive already narrowed by the
 * other picker and the date range (facets.ts), each with a show count, and the
 * placeholder says how many options are left.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useOptimistic, useState, useTransition } from "react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@repo/ui/components/combobox";
import type { FacetOption } from "./facets";
import { hasActiveFilters, withIds, type CalendarFilters } from "@/lib/calendar-href";
import { protoHref, type ProtoState } from "./proto-href";

type SceneOption = FacetOption & { slug: string };

function Eyebrow({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </label>
  );
}

export function FilterBar({
  filters,
  venues,
  artists,
  kinds,
  scenes,
  state,
}: {
  filters: CalendarFilters;
  venues: FacetOption[];
  artists: FacetOption[];
  /** The kinds of night (kinds.ts), with counts like the other pickers. */
  kinds: SceneOption[];
  scenes: SceneOption[];
  /** B2's own URL state (scenes, untagged, a `from` window: proto-href.ts), kept when a filter changes. */
  state: ProtoState;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [current, setOptimistic] = useOptimistic(filters);
  const [currentScenes, setOptimisticScenes] = useOptimistic(state.scenes);
  const [currentKinds, setOptimisticKinds] = useOptimistic(state.kinds);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  function navigate(next: CalendarFilters, nextScenes: string[] = currentScenes, nextKinds: string[] = currentKinds) {
    startTransition(() => {
      setOptimistic(next);
      setOptimisticScenes(nextScenes);
      setOptimisticKinds(nextKinds);
      router.push(protoHref(next, { ...state, scenes: nextScenes, kinds: nextKinds }), { scroll: false });
    });
  }

  const narrowing = currentKinds.length + currentScenes.length + current.venueIds.length + current.artistIds.length;
  const active = hasActiveFilters(current) || currentScenes.length > 0 || currentKinds.length > 0;

  return (
    <div aria-busy={isPending} className="border bg-muted p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        {/* Phones: the filters sit behind one toggle that says how many are active. */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex h-9 w-full items-center gap-2 border border-input bg-background px-3 text-xs font-semibold uppercase tracking-[0.06em] md:hidden"
        >
          Filter shows
          {narrowing > 0 && <span className="bg-foreground px-1.5 text-xs text-background">{narrowing}</span>}
          <span aria-hidden="true" className={`ml-auto transition-transform ${open ? "rotate-90" : ""}`}>
            ›
          </span>
        </button>

        <div id={panelId} className={`${open ? "flex" : "hidden"} min-w-0 flex-1 flex-col gap-3 md:flex md:flex-row`}>
          <div className="min-w-0 flex-1 [&_[data-slot=combobox-chips]]:bg-background">
            <Eyebrow htmlFor="filter-kinds">Type</Eyebrow>
            <FacetPicker
              inputId="filter-kinds"
              placeholder="Any type"
              options={kinds}
              selectedIds={kinds.filter((o) => currentKinds.includes(o.slug)).map((o) => o.id)}
              onChange={(ids) => navigate(current, currentScenes, kinds.filter((o) => ids.includes(o.id)).map((o) => o.slug))}
            />
          </div>
          <div className="min-w-0 flex-1 [&_[data-slot=combobox-chips]]:bg-background">
            <Eyebrow htmlFor="filter-scenes">Scenes</Eyebrow>
            <FacetPicker
              inputId="filter-scenes"
              placeholder="Any scene"
              options={scenes}
              selectedIds={scenes.filter((o) => currentScenes.includes(o.slug)).map((o) => o.id)}
              onChange={(ids) => navigate(current, scenes.filter((o) => ids.includes(o.id)).map((o) => o.slug))}
            />
          </div>
          <div className="min-w-0 flex-1 [&_[data-slot=combobox-chips]]:bg-background">
            <Eyebrow htmlFor="filter-venues">Venues</Eyebrow>
            <FacetPicker
              inputId="filter-venues"
              placeholder={`Any of ${venues.filter((o) => o.count > 0).length} venues`}
              options={venues}
              selectedIds={current.venueIds}
              onChange={(ids) => navigate(withIds(current, "venueIds", ids))}
            />
          </div>
          <div className="min-w-0 flex-1 [&_[data-slot=combobox-chips]]:bg-background">
            <Eyebrow htmlFor="filter-artists">Artists</Eyebrow>
            <FacetPicker
              inputId="filter-artists"
              placeholder={`Any of ${artists.filter((o) => o.count > 0).length} artists`}
              options={artists}
              selectedIds={current.artistIds}
              onChange={(ids) => navigate(withIds(current, "artistIds", ids))}
            />
          </div>
        </div>
      </div>

      {/* Always in the DOM: a live region inserted together with its text may not be announced. */}
      <div className={`flex items-center gap-3 text-sm ${active || isPending ? "mt-2 h-6" : ""}`}>
        {active && (
          <Link href="/" className="underline underline-offset-4">
            Clear filters
          </Link>
        )}
        <span role="status" className="text-muted-foreground">
          {isPending ? "Updating…" : ""}
        </span>
      </div>
    </div>
  );
}

// OptionPicker (filter-header.tsx) plus a show count on each option, so the
// list says how much each choice would leave. Typing still filters by name.
function FacetPicker({
  inputId,
  placeholder,
  options,
  selectedIds,
  onChange,
}: {
  inputId: string;
  placeholder: string;
  options: FacetOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}) {
  const anchor = useComboboxAnchor();
  const selected = options.filter((o) => selectedIds.includes(o.id));
  return (
    <Combobox
      multiple
      items={options}
      value={selected}
      itemToStringLabel={(o: FacetOption) => o.name}
      isItemEqualToValue={(a: FacetOption, b: FacetOption) => a.id === b.id}
      onValueChange={(next: FacetOption[]) => onChange(next.map((o) => o.id))}
    >
      <ComboboxChips ref={anchor}>
        <ComboboxValue>
          {(values: FacetOption[]) => (
            <>
              {values.map((o) => (
                <ComboboxChip key={o.id} removeLabel={`Remove ${o.name}`}>
                  {o.name}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput id={inputId} placeholder={values.length > 0 ? "" : placeholder} />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>No matches in these dates</ComboboxEmpty>
        <ComboboxList>
          {(o: FacetOption) => (
            <ComboboxItem key={o.id} value={o} disabled={!o.selectable}>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {o.count}
                <span className="sr-only"> {o.count === 1 ? "show" : "shows"}{o.count === 0 ? " in these dates" : ""}</span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
