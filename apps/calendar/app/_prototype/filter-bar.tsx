"use client";

/**
 * PROTOTYPE · B2's filter bar: the same filters as `FilterHeader`, restyled
 * into one compact panel so the calendar starts higher on the page.
 *
 *  - "When" (the month select) comes first: date is the primary way people
 *    browse a calendar.
 *  - Venues and artists are secondary. On phones they sit behind a "Filters"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui/components/select";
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
import { buildCalendarHref, hasActiveFilters, withIds, type CalendarFilters } from "@/lib/calendar-href";

type MonthOption = { value: string; label: string };
const NEXT_FOUR_WEEKS = "next-four-weeks";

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
  months,
}: {
  filters: CalendarFilters;
  venues: FacetOption[];
  artists: FacetOption[];
  months: MonthOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [current, setOptimistic] = useOptimistic(filters);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  function navigate(next: CalendarFilters) {
    startTransition(() => {
      setOptimistic(next);
      router.push(buildCalendarHref(next), { scroll: false });
    });
  }

  const narrowing = current.venueIds.length + current.artistIds.length;

  return (
    <div aria-busy={isPending} className="mt-6 border bg-muted p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex items-end gap-2 md:block">
          <div className="min-w-0 flex-1">
            <Eyebrow htmlFor="filter-month">When</Eyebrow>
            <Select
              value={current.month ?? NEXT_FOUR_WEEKS}
              items={[{ value: NEXT_FOUR_WEEKS, label: "Next four weeks" }, ...months]}
              onValueChange={(value) => navigate({ ...current, month: value === NEXT_FOUR_WEEKS ? null : value })}
            >
              <SelectTrigger id="filter-month" className="w-full bg-background font-semibold md:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NEXT_FOUR_WEEKS}>Next four weeks</SelectItem>
                {months.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
            className="flex h-8 shrink-0 items-center gap-1.5 border border-input bg-background px-3 text-xs font-semibold uppercase tracking-[0.06em] md:hidden"
          >
            Filters
            {narrowing > 0 && (
              <span className="bg-foreground px-1.5 text-xs text-background">{narrowing}</span>
            )}
          </button>
        </div>

        <div id={panelId} className={`${open ? "flex" : "hidden"} min-w-0 flex-1 flex-col gap-3 md:flex md:flex-row`}>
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
      <div className={`flex items-center gap-3 text-sm ${hasActiveFilters(current) || isPending ? "mt-2 h-6" : ""}`}>
        {hasActiveFilters(current) && (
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
