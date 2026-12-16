'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Heart, MapPin, ShoppingBag, Star } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SafeImage } from '@/components/ui/SafeImage';
import { FoodItemModal } from '@/components/ui/FoodItemModal';
import { EmptyState } from '@/components/ui/States';
import { usePlatformStore } from '@/stores/platformStore';
import type { FoodItem } from '@/types';
import { formatCurrency } from '@/utils';

export default function RestaurantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { restaurants, categories, foodItems, reviews, favoriteRestaurantIds, toggleFavoriteRestaurant, cart } =
    usePlatformStore();
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');

  const restaurant = restaurants.find((r) => r.id === id);

  if (!restaurant) {
    return (
      <div className="flex min-h-screen flex-col">
        <PublicNavbar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <EmptyState
            title="Restaurant not found"
            description="This restaurant profile may have moved or been deactivated."
            action={
              <Link href="/explore/restaurants" className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white">
                Browse Restaurants
              </Link>
            }
          />
        </main>
        <PublicFooter />
      </div>
    );
  }

  const restCategories = categories.filter((c) => c.restaurantId === restaurant.id);
  const menu = foodItems.filter((f) => f.restaurantId === restaurant.id);
  const visibleMenu = activeCategory === 'All' ? menu : menu.filter((m) => m.categoryId === activeCategory);
  const restReviews = reviews.filter((rev) => rev.restaurantId === restaurant.id);
  const isFav = favoriteRestaurantIds.includes(restaurant.id);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/explore/restaurants" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#F97316] dark:text-slate-300">
          <ArrowLeft className="h-4 w-4" /> Back to Restaurants
        </Link>

        {/* Cover & Header */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="relative h-56 sm:h-72">
            <SafeImage src={restaurant.coverImage ?? restaurant.image} alt={restaurant.name} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
            <button
              type="button"
              onClick={() => toggleFavoriteRestaurant(restaurant.id)}
              className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-900 shadow"
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
              {isFav ? 'Saved' : 'Save'}
            </button>
            <div className="absolute bottom-5 left-6 right-6 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#16A34A] px-2.5 py-0.5 text-xs font-bold">
                  {restaurant.isOpen ? 'OPEN NOW' : 'CLOSED'}
                </span>
                {restaurant.tags.map((t) => (
                  <span key={t} className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur">
                    {t}
                  </span>
                ))}
              </div>
              <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">{restaurant.name}</h1>
              <p className="mt-1 text-sm text-slate-200">{restaurant.cuisine.join(' • ')}</p>
            </div>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-4">
            <div className="flex items-center gap-2 text-sm">
              <Star className="h-5 w-5 fill-[#FACC15] text-[#FACC15]" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{restaurant.rating} ({restaurant.reviewCount}+)</p>
                <p className="text-xs text-slate-500">Customer Rating</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-5 w-5 text-[#F97316]" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{restaurant.deliveryTime} mins</p>
                <p className="text-xs text-slate-500">Estimated Delivery</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-5 w-5 text-[#16A34A]" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{restaurant.address.street}</p>
                <p className="text-xs text-slate-500">{restaurant.address.city}</p>
              </div>
            </div>
            <div className="flex items-center justify-end">
              {cart.length > 0 && (
                <Link
                  href="/customer?tab=cart"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-bold text-white shadow"
                >
                  <ShoppingBag className="h-4 w-4" /> View Cart ({cart.reduce((s, c) => s + c.quantity, 0)})
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter */}
        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              activeCategory === 'All'
                ? 'bg-[#F97316] text-white'
                : 'bg-white text-slate-700 border border-orange-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800'
            }`}
          >
            All Items ({menu.length})
          </button>
          {restCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                activeCategory === cat.id
                  ? 'bg-[#F97316] text-white'
                  : 'bg-white text-slate-700 border border-orange-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Items */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {visibleMenu.map((item) => (
            <div
              key={item.id}
              className="flex gap-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl">
                <SafeImage src={item.image} alt={item.name} className="h-full w-full" />
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block h-3 w-3 rounded-full ${item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'}`}
                      title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                    />
                    <span className="text-xs font-semibold text-amber-600">★ {item.rating}</span>
                  </div>
                  <h3 className="mt-1 font-heading text-base font-bold text-slate-900 dark:text-white">{item.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-heading text-base font-bold text-slate-900 dark:text-white">{formatCurrency(item.price)}</span>
                  <button
                    type="button"
                    disabled={!item.isAvailable}
                    onClick={() => setSelectedFood(item)}
                    className="rounded-xl bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#F97316] transition hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
                  >
                    {item.isAvailable ? '+ Add to Cart' : 'Unavailable'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Reviews */}
        {restReviews.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">Verified Diner Reviews</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {restReviews.map((rev) => (
                <div key={rev.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900 dark:text-white">{rev.userName}</p>
                    <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">★ {rev.rating}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  {rev.reply && (
                    <div className="mt-3 rounded-xl bg-orange-50/70 p-3 text-xs dark:bg-slate-800">
                      <p className="font-bold text-[#F97316]">{rev.reply.userName} replied:</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{rev.reply.comment}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
      <FoodItemModal item={selectedFood} open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} />
    </div>
  );
}
