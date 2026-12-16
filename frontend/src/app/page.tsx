'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bike,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SafeImage } from '@/components/ui/SafeImage';
import { FoodItemModal } from '@/components/ui/FoodItemModal';
import { usePlatformStore } from '@/stores/platformStore';
import type { FoodItem } from '@/types';
import { formatCurrency } from '@/utils';

const POPULAR_CATEGORIES = [
  { name: 'Biryani', emoji: '🍛', count: '42 kitchens', color: 'from-orange-500/15 to-amber-500/10' },
  { name: 'South Indian', emoji: '🥞', count: '38 kitchens', color: 'from-emerald-500/15 to-green-500/10' },
  { name: 'Pizza', emoji: '🍕', count: '29 kitchens', color: 'from-rose-500/15 to-orange-500/10' },
  { name: 'Burger', emoji: '🍔', count: '34 kitchens', color: 'from-amber-500/15 to-yellow-500/10' },
  { name: 'Chinese', emoji: '🥢', count: '31 kitchens', color: 'from-red-500/15 to-orange-500/10' },
  { name: 'Healthy', emoji: '🥗', count: '24 kitchens', color: 'from-green-500/15 to-teal-500/10' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Discover & Customize',
    desc: 'Filter curated local kitchens by cuisine, dietary preference, or prep time and customize every dish.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Live Kitchen Routing',
    desc: 'Orders flow directly into the restaurant’s Kanban Kitchen Display System for zero-delay prep.',
    icon: Flame,
  },
  {
    step: '03',
    title: 'OTP-Verified Delivery',
    desc: 'Track your rider in real time and complete handover securely with your 4-digit delivery OTP.',
    icon: ShieldCheck,
  },
];

const TESTIMONIALS = [
  {
    name: 'Aarav Sharma',
    city: 'Bangalore',
    quote: 'My Hyderabadi Dum Biryani arrives piping hot in 25 minutes, and the OTP handover gives total peace of mind.',
    rating: 5,
  },
  {
    name: 'Vikram Malhotra',
    city: 'Spice & Saffron Kitchen',
    quote: 'Syncing our front desk directly with the Kitchen Kanban board cut our prep delays by nearly 40%.',
    rating: 5,
  },
  {
    name: 'Karthik Reddy',
    city: 'Delivery Partner',
    quote: 'Instant earnings visibility, fair zone payouts, and clear restaurant pickup instructions every single shift.',
    rating: 5,
  },
];

export default function HomePage() {
  const router = useRouter();
  const { restaurants, foodItems, coupons, banners } = usePlatformStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);

  const featuredRestaurants = restaurants.filter((r) => r.isFeatured).slice(0, 4);
  const trendingFoods = foodItems.slice(0, 6);
  const activeCoupons = coupons.filter((c) => c.isActive).slice(0, 3);
  const activeBanner = banners.find((b) => b.isActive);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/explore/food?q=${encodeURIComponent(q)}` : '/explore/food');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF7ED] via-white to-orange-50/70 pt-10 pb-16 sm:pt-16 sm:pb-24 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#F97316]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-[#16A34A]/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#F97316] shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <Sparkles className="h-3.5 w-3.5" />
              Bridging the Gap Between Kitchens and Customers
            </div>

            <h1 className="mt-5 font-heading text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Fresh Kitchens,{' '}
              <span className="bg-gradient-to-r from-[#F97316] to-[#16A34A] bg-clip-text text-transparent">
                Smart Delivery
              </span>
              , Zero Friction.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Order authentic dishes from top-rated Indian and global kitchens, or explore BiteBridge&apos;s complete 10-role operating system spanning KDS, fleet dispatch, FinOps, and AI insights.
            </p>

            {/* Food Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-orange-200 bg-white p-2 shadow-xl shadow-orange-500/10 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <MapPin className="h-5 w-5 shrink-0 text-[#F97316]" />
                <span className="hidden text-xs font-semibold text-slate-500 sm:inline">Bangalore</span>
                <span className="hidden h-4 w-px bg-slate-200 sm:inline dark:bg-slate-700" />
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search biryani, masala dosa, woodfire pizza..."
                  className="w-full bg-transparent py-2 text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition hover:bg-[#EA580C]"
              >
                Find Food <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900"
              >
                Explore 10 Role Dashboards <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore/restaurants"
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-orange-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Browse Kitchens
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-orange-100 pt-6 dark:border-slate-800">
              <div>
                <p className="font-heading text-2xl font-bold text-slate-900 dark:text-white">24 min</p>
                <p className="text-xs text-slate-500">Avg. Doorstep ETA</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#16A34A]">4.8★</p>
                <p className="text-xs text-slate-500">Verified Diner Rating</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-[#F97316]">10 Roles</p>
                <p className="text-xs text-slate-500">Unified Live Workflow</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-3xl border border-orange-100 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <div className="h-[380px] overflow-hidden rounded-2xl">
                <SafeImage
                  src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1000&auto=format&fit=crop&q=80"
                  alt="BiteBridge Gourmet Spread"
                  className="h-full w-full"
                />
              </div>
              <div className="glass-card absolute bottom-6 left-6 right-6 rounded-2xl border border-white/40 p-4 shadow-lg dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Live Kitchen Sync</p>
                    <p className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                      {activeBanner?.title ?? 'Hyderabadi Dum Biryani'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {activeBanner?.subtitle ?? 'Flat ₹100 OFF with code BITE100'}
                    </p>
                  </div>
                  <span className="rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white">25 min</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Popular Food Categories */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Cravings by Category</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Popular Food Categories
            </h2>
          </div>
          <Link href="/explore/food" className="text-sm font-semibold text-[#F97316] hover:underline">
            View all dishes →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {POPULAR_CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              href={`/explore/restaurants?cuisine=${encodeURIComponent(cat.name)}`}
              className={`group rounded-2xl border border-orange-100 bg-gradient-to-br ${cat.color} p-5 text-center transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800`}
            >
              <span className="text-4xl">{cat.emoji}</span>
              <h3 className="mt-3 font-heading text-sm font-bold text-slate-900 group-hover:text-[#F97316] dark:text-white">
                {cat.name}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{cat.count}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="bg-white/80 py-14 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Verified Partners</p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                Featured Restaurants
              </h2>
            </div>
            <Link href="/explore/restaurants" className="text-sm font-semibold text-[#F97316] hover:underline">
              Explore all →
            </Link>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredRestaurants.map((rest) => (
              <Link
                key={rest.id}
                href={`/restaurant/${rest.id}`}
                className="group overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-44 overflow-hidden">
                  <SafeImage src={rest.image} alt={rest.name} className="h-full w-full transition duration-300 group-hover:scale-105" />
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow">
                    <Clock className="mr-1 inline h-3 w-3 text-[#F97316]" />
                    {rest.deliveryTime} min
                  </span>
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2.5 py-1 text-xs font-bold text-white shadow">
                    <Star className="h-3 w-3 fill-white" /> {rest.rating}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-heading text-base font-bold text-slate-900 group-hover:text-[#F97316] dark:text-white">
                    {rest.name}
                  </h3>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{rest.cuisine.join(' • ')}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <span>Min {formatCurrency(rest.minimumOrder)}</span>
                    <span className="font-semibold text-[#16A34A]">Fee {formatCurrency(rest.deliveryFee)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Food Items */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Most Ordered Today</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Trending Food Items
            </h2>
          </div>
          <Link href="/explore/food" className="text-sm font-semibold text-[#F97316] hover:underline">
            Browse menu →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trendingFoods.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative h-44">
                <SafeImage src={item.image} alt={item.name} className="h-full w-full" />
                <span
                  className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                    item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'
                  }`}
                >
                  {item.isVeg ? 'VEG' : 'NON-VEG'}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">{item.name}</h3>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FACC15]" /> {item.rating}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <span className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                      {formatCurrency(item.price)}
                    </span>
                    {item.originalPrice && (
                      <span className="ml-2 text-xs text-slate-400 line-through">{formatCurrency(item.originalPrice)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFood(item)}
                    className="rounded-xl bg-orange-50 px-3.5 py-2 text-xs font-bold text-[#F97316] transition hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
                  >
                    + Customize & Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Special Offers */}
      <section className="bg-gradient-to-r from-[#0F172A] to-slate-900 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">Save More in INR</p>
              <h2 className="mt-1 font-heading text-2xl font-bold sm:text-3xl">Special Offers & Promo Codes</h2>
            </div>
            <Link href="/explore/food" className="text-sm font-semibold text-[#FACC15] hover:underline">
              Apply at checkout →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {activeCoupons.map((coupon) => (
              <div
                key={coupon.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-slate-800/70 p-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316]/20 px-2.5 py-1 text-xs font-bold text-[#F97316]">
                    <Tag className="h-3.5 w-3.5" /> {coupon.code}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-bold">{coupon.name}</h3>
                  <p className="mt-1 text-sm text-slate-300">{coupon.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(coupon.code);
                    toast.success(`Copied promo code ${coupon.code}!`);
                  }}
                  className="mt-4 w-full rounded-xl border border-slate-600 py-2 text-xs font-semibold text-white transition hover:border-[#F97316] hover:bg-[#F97316]"
                >
                  Copy Code: {coupon.code}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How BiteBridge Works & Platform Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Seamless Architecture</p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            How BiteBridge Works
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] dark:bg-orange-500/15">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="font-heading text-3xl font-extrabold text-orange-100 dark:text-slate-800">{item.step}</span>
                </div>
                <h3 className="mt-4 font-heading text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Platform Benefits */}
        <div className="mt-12 grid gap-4 rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 to-emerald-50/70 p-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
          {[
            { icon: Utensils, title: 'Curated Hygiene Kitchens', text: '100% verified restaurant partners & fresh prep timers' },
            { icon: Clock, title: 'Live Kanban KDS', text: 'Instant kitchen routing cuts wait times dramatically' },
            { icon: Award, title: 'Loyalty BitePoints', text: 'Earn redeemable points on every INR spent' },
            { icon: CheckCircle2, title: 'GST & FinOps Ready', text: 'Transparent invoices, settlements & rider payouts' },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#16A34A] shadow-sm dark:bg-slate-800">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-heading text-sm font-bold text-slate-900 dark:text-white">{b.title}</h4>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{b.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white/80 py-14 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-heading text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Loved Across Our Food Ecosystem
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex gap-1 text-[#FACC15]">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-[#FACC15]" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.city}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Restaurant & Delivery Partnership Sections */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#F97316] to-[#EA580C] p-8 text-white shadow-lg">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Store className="h-3.5 w-3.5" /> Restaurant Partners
            </span>
            <h3 className="mt-4 font-heading text-2xl font-bold">Grow Your Kitchen Orders</h3>
            <p className="mt-2 text-sm text-orange-50">
              Access our Kitchen Display Board, real-time inventory alerts, automated GST settlements, and targeted festival campaigns.
            </p>
          </div>
          <Link
            href="/partner/restaurant"
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#EA580C] transition hover:bg-orange-50"
          >
            Become a Restaurant Partner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#16A34A] to-[#15803D] p-8 text-white shadow-lg">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Bike className="h-3.5 w-3.5" /> Delivery Fleet
            </span>
            <h3 className="mt-4 font-heading text-2xl font-bold">Deliver on Your Schedule</h3>
            <p className="mt-2 text-sm text-emerald-50">
              Earn competitive per-drop pay plus 100% customer tips, weekly instant payouts, and smart route guidance.
            </p>
          </div>
          <Link
            href="/partner/delivery"
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#15803D] transition hover:bg-emerald-50"
          >
            Become a Delivery Partner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <PublicFooter />

      <FoodItemModal item={selectedFood} open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} />
    </div>
  );
}
