'use client';

import { Scale, X } from 'lucide-react';
import type { RestaurantComparisonRow } from '@/lib/restaurantComparison';
import { formatCurrency } from '@/utils';

interface RestaurantComparisonPanelProps {
  rows: RestaurantComparisonRow[];
  onRemove: (restaurantId: string) => void;
  onClear: () => void;
}

export function RestaurantComparisonPanel({
  rows,
  onRemove,
  onClear,
}: RestaurantComparisonPanelProps) {
  if (rows.length === 0) return null;

  return (
    <div className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-[#F97316]" />
          <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
            Restaurant Comparison ({rows.length}/3)
          </h3>
          {rows.length === 1 && (
            <span className="text-xs text-slate-500">Select 1–2 more kitchens to compare side by side</span>
          )}
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-semibold text-slate-400 hover:text-rose-500"
        >
          Clear Comparison
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-3 font-semibold">Metric</th>
              {rows.map((r) => (
                <th key={r.restaurantId} className="py-2 pr-3 font-bold text-slate-900 dark:text-white">
                  <div className="flex items-center justify-between gap-1">
                    <span>{r.name}</span>
                    <button
                      type="button"
                      onClick={() => onRemove(r.restaurantId)}
                      aria-label={`Remove ${r.name}`}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            <tr>
              <td className="py-2 pr-3 font-medium text-slate-500">Rating</td>
              {rows.map((r) => (
                <td key={r.restaurantId} className="py-2 pr-3 font-bold text-[#16A34A]">
                  ★ {r.rating} <span className="font-normal text-slate-400">({r.reviewCount})</span>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pr-3 font-medium text-slate-500">Delivery Estimate</td>
              {rows.map((r) => (
                <td key={r.restaurantId} className="py-2 pr-3">
                  {r.deliveryMinutes !== null ? `${r.deliveryMinutes} mins` : 'Unavailable'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pr-3 font-medium text-slate-500">Delivery Fee / Min Order</td>
              {rows.map((r) => (
                <td key={r.restaurantId} className="py-2 pr-3">
                  {formatCurrency(r.deliveryFee)} / {formatCurrency(r.minimumOrder)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pr-3 font-medium text-slate-500">Menu Price Range</td>
              {rows.map((r) => (
                <td key={r.restaurantId} className="py-2 pr-3">
                  {r.minDishPrice !== null && r.maxDishPrice !== null
                    ? `${formatCurrency(r.minDishPrice)} – ${formatCurrency(r.maxDishPrice)}`
                    : 'No available dishes'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 pr-3 font-medium text-slate-500">Avg Dish Price</td>
              {rows.map((r) => (
                <td key={r.restaurantId} className="py-2 pr-3 font-semibold">
                  {r.avgDishPrice !== null ? `${formatCurrency(r.avgDishPrice)} (${r.availableDishCount} dishes)` : '—'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
