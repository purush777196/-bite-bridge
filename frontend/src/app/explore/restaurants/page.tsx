'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, Filter, Heart, MapPin, Search, Star } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SafeImage } from '@/components/ui/SafeImage';
import { EmptyState } from '@/components/ui/States';
import { usePlatformStore } from '@/stores/platformStore';
import { formatCurrency } from '@/utils';

function ExploreRestaurantsContent() {
  const params = useSearchParams();
  const initialCuisine = params.get('cuisine') ?? 'All';
  const { restaurants, favoriteRestaurantIds, toggleFavoriteRestaurant } = usePlatformStore();

  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [minRating, setMinRating] = useState(0);
  const [onlyOpen, setOnlyOpen] = useState(false);

  const cuisines = useMemo(() => {
    const set = new Set<string>(['All']);
    restaurants.forEach((r) => r.cuisine.forEach((c) => set.add(c)));
    return Array.from(set);
  }, [restaurants]);

  const filtered = useMemo(() => {
    return restaurants.filter((r) => {
      if (onlyOpen && !r.isOpen) return false;
      if (r.rating < minRating) return false;
      if (cuisine !== 'All' && !r.cuisine.includes(cuisine)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.cuisine.some((c) => c.toLowerCase().includes(q)) ||
          r.address.city.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [restaurants, query, cuisine, minRating, onlyOpen]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Curated Kitchens</p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-slate-900 dark:text-white">Explore Restaurants</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse verified restaurant partners with live prep times and transparent INR pricing.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search kitchen or cuisine..."
            className="w-full rounded-xl border border-orange-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="mr-1 h-4 w-4 text-[#F97316]" />
          {cuisines.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCuisine(c)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                cuisine === c
                  ? 'bg-[#F97316] text-white'
                  : 'bg-orange-50/70 text-slate-700 hover:bg-orange-100 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span>Min Rating:</span>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
            >
              <option value={0}>All</option>
              <option value={4.5}>4.5★ & up</option>
              <option value={4.7}>4.7★ & up</option>
            </select>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} className="accent-[#16A34A]" />
            Open Now
          </label>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No restaurants match your filters"
            description="Try clearing the cuisine or minimum rating filter."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCuisine('All');
                  setMinRating(0);
                  setOnlyOpen(false);
                }}
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rest) => {
            const isFav = favoriteRestaurantIds.includes(rest.id);
            return (
              <div
                key={rest.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-48 overflow-hidden">
                  <Link href={`/restaurant/${rest.id}`}>
                    <SafeImage src={rest.image} alt={rest.name} className="h-full w-full transition duration-300 group-hover:scale-105" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteRestaurant(rest.id)}
                    aria-label="Toggle favorite restaurant"
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow transition hover:scale-105"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                  <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-white">
                    <Clock className="mr-1 inline h-3 w-3 text-[#FACC15]" />
                    {rest.deliveryTime} mins
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/restaurant/${rest.id}`} className="font-heading text-lg font-bold text-slate-900 hover:text-[#F97316] dark:text-white">
                        {rest.name}
                      </Link>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#16A34A] px-2 py-0.5 text-xs font-bold text-white">
                        <Star className="h-3 w-3 fill-white" /> {rest.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#F97316]">{rest.cuisine.join(' • ')}</p>
                    <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{rest.description}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> {rest.address.city}
                    </span>
                    <span>
                      Min {formatCurrency(rest.minimumOrder)} • Fee {formatCurrency(rest.deliveryFee)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function ExploreRestaurantsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm">Loading restaurants...</div>}>
        <ExploreRestaurantsContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
