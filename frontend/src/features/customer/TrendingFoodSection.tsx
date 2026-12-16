'use client';

import { useMemo } from 'react';
import { Flame, UtensilsCrossed } from 'lucide-react';
import { EmptyState } from '@/components/ui/States';
import { rankTrendingFood } from '@/lib/trendingFood';
import type { FoodItem, Order, Restaurant } from '@/types';
import { formatCurrency } from '@/utils';

interface TrendingFoodSectionProps {
  foodItems: FoodItem[];
  orders: Order[];
  restaurants: Restaurant[];
  onSelectFood: (item: FoodItem) => void;
}

export function TrendingFoodSection({
  foodItems,
  orders,
  restaurants,
  onSelectFood,
}: TrendingFoodSectionProps) {
  const restMap = useMemo(() => new Map(restaurants.map((r) => [r.id, r.name])), [restaurants]);
  const trending = useMemo(() => rankTrendingFood(foodItems, orders, 6), [foodItems, orders]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-slate-900 dark:text-white">
          <Flame className="h-5 w-5 text-[#F97316]" /> Trending Right Now
        </h2>
        <span className="text-xs text-slate-500">Ranked by completed orders</span>
      </div>

      {trending.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-8 w-8" />}
          title="No trending dishes yet"
          description="Available dishes will appear here once completed orders are recorded."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {trending.map(({ item, completedQuantity }) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-[#F97316] dark:bg-orange-500/15">
                  {completedQuantity} ordered
                </span>
                <h3 className="mt-1 truncate font-heading text-sm font-bold text-slate-900 dark:text-white">
                  {item.name}
                </h3>
                <p className="truncate text-xs text-slate-500">
                  {restMap.get(item.restaurantId) ?? 'Partner Kitchen'} • {formatCurrency(item.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectFood(item)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-[#F97316] transition hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
              >
                <UtensilsCrossed className="h-3.5 w-3.5" /> Order
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
