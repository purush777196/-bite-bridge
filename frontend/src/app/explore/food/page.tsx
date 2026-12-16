'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Heart, Search, ShoppingBag, Star } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyState } from '@/components/ui/States';
import { FoodItemModal } from '@/components/ui/FoodItemModal';
import { usePlatformStore } from '@/stores/platformStore';
import type { FoodItem } from '@/types';
import { formatCurrency } from '@/utils';

function ExploreFoodContent() {
  const params = useSearchParams();
  const initialQuery = params.get('q') ?? '';
  const { foodItems, restaurants, favoriteFoodIds, toggleFavoriteFood, cart } = usePlatformStore();

  const [query, setQuery] = useState(initialQuery);
  const [vegOnly, setVegOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(600);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);

  const filtered = useMemo(() => {
    return foodItems.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (item.price > maxPrice) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const restName = restaurants.find((r) => r.id === item.restaurantId)?.name.toLowerCase() ?? '';
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          restName.includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [foodItems, restaurants, query, vegOnly, maxPrice]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Fresh From Partner Kitchens</p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-slate-900 dark:text-white">Explore Food & Dishes</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click any dish to customize spice level, portion size, or add-ons before adding to your cart.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes, biryani, dosa..."
              className="w-full rounded-xl border border-orange-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          {cart.length > 0 && (
            <Link
              href="/customer?tab=cart"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow"
            >
              <ShoppingBag className="h-4 w-4" /> Checkout ({cart.reduce((s, c) => s + c.quantity, 0)})
            </Link>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} className="accent-[#16A34A]" />
            Pure Veg Only
          </label>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium text-slate-600 dark:text-slate-300">Max Price: {formatCurrency(maxPrice)}</span>
          <input
            type="range"
            min={150}
            max={600}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="accent-[#F97316]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No dishes found"
            description="Adjust your price slider or search query to see more dishes."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setVegOnly(false);
                  setMaxPrice(600);
                }}
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
              >
                Clear Filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const rest = restaurants.find((r) => r.id === item.restaurantId);
            const isFav = favoriteFoodIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-48">
                  <SafeImage src={item.image} alt={item.name} className="h-full w-full" />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                      item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'
                    }`}
                  >
                    {item.isVeg ? 'VEG' : 'NON-VEG'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteFood(item.id)}
                    aria-label="Favorite food item"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white">{item.name}</h2>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FACC15]" /> {item.rating}
                      </span>
                    </div>
                    {rest && (
                      <Link href={`/restaurant/${rest.id}`} className="mt-0.5 block text-xs font-semibold text-[#F97316] hover:underline">
                        {rest.name} • {rest.deliveryTime} mins
                      </Link>
                    )}
                    <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div>
                      <span className="font-heading text-lg font-bold text-slate-900 dark:text-white">{formatCurrency(item.price)}</span>
                      {item.originalPrice && (
                        <span className="ml-2 text-xs text-slate-400 line-through">{formatCurrency(item.originalPrice)}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => setSelectedFood(item)}
                      className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
                    >
                      {item.isAvailable ? '+ Add' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FoodItemModal item={selectedFood} open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} />
    </main>
  );
}

export default function ExploreFoodPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm">Loading dishes...</div>}>
        <ExploreFoodContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
