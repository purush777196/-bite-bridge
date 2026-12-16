'use client';

import { AlertTriangle } from 'lucide-react';
import { COMMON_ALLERGENS } from '@/lib/allergenFilters';

interface AllergenFilterBarProps {
  excluded: string[];
  hideUnknown: boolean;
  onChangeExcluded: (next: string[]) => void;
  onChangeHideUnknown: (next: boolean) => void;
}

export function AllergenFilterBar({
  excluded,
  hideUnknown,
  onChangeExcluded,
  onChangeHideUnknown,
}: AllergenFilterBarProps) {
  function toggle(allergen: string) {
    const next = excluded.includes(allergen)
      ? excluded.filter((a) => a !== allergen)
      : [...excluded, allergen];
    onChangeExcluded(next);
  }

  return (
    <div className="rounded-2xl border border-amber-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
          <AlertTriangle className="h-4 w-4 text-amber-500" /> Allergen Exclusion Filters
          <span className="font-normal text-slate-500">
            (Declared allergens only — cross-contact possible; safety is not guaranteed)
          </span>
        </span>
        {(excluded.length > 0 || hideUnknown) && (
          <button
            type="button"
            onClick={() => {
              onChangeExcluded([]);
              onChangeHideUnknown(false);
            }}
            className="text-[11px] font-semibold text-slate-400 hover:text-rose-500"
          >
            Reset
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {COMMON_ALLERGENS.map((allergen) => {
          const active = excluded.includes(allergen);
          return (
            <button
              key={allergen}
              type="button"
              onClick={() => toggle(allergen)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-amber-50 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              No {allergen}
            </button>
          );
        })}
        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={hideUnknown}
            onChange={(e) => onChangeHideUnknown(e.target.checked)}
            className="accent-amber-500"
          />
          Hide unknown allergen info
        </label>
      </div>
    </div>
  );
}
