'use client';

import { Eye, Trash2, X } from 'lucide-react';
import type { FoodItem, Restaurant } from '@/types';
import { formatCurrency } from '@/utils';

interface RecentlyViewedStripProps {
  foodIds: string[];
  foodItems: FoodItem[];
  restaurants: Restaurant[];
  onSelectFood: (item: FoodItem) => void;
  onRemoveOne: (foodItemId: string) => void;
  onClearAll: () => void;
}

export function RecentlyViewedStrip({
  foodIds,
  foodItems,
  restaurants,
  onSelectFood,
  onRemoveOne,
  onClearAll,
}: RecentlyViewedStripProps) {
  const foodMap = new Map(foodItems.map((f) => [f.id, f]));
  const restMap = new Map(restaurants.map((r) => [r.id, r.name]));
  const items = foodIds.map((id) => foodMap.get(id)).filter((x): x is FoodItem => Boolean(x));

  if (items.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-slate-900 dark:text-white">
          <Eye className="h-4 w-4 text-[#F97316]" /> Recently Viewed Dishes ({items.length})
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear History
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex min-w-[200px] shrink-0 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
          >
            <button
              type="button"
              onClick={() => onSelectFood(item)}
              className="min-w-0 text-left"
            >
              <p className="truncate text-xs font-bold text-slate-900 hover:text-[#F97316] dark:text-white">
                {item.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {restMap.get(item.restaurantId) ?? 'Kitchen'} • {formatCurrency(item.price)}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onRemoveOne(item.id)}
              aria-label={`Remove ${item.name} from history`}
              className="shrink-0 text-slate-400 hover:text-rose-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
