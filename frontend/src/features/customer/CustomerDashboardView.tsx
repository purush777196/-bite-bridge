'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  Bell,
  Compass,
  CreditCard,
  Heart,
  History,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard, EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrderTimeline } from '@/components/ui/OrderTimeline';
import { SafeImage } from '@/components/ui/SafeImage';
import { FoodItemModal } from '@/components/ui/FoodItemModal';
import { Modal } from '@/components/ui/Modal';
import { ReviewsAndLoyaltySection } from '@/features/customer/ReviewsAndLoyaltySection';
import { AiMealConcierge } from '@/features/customer/AiMealConcierge';
import { AllergenFilterBar } from '@/features/customer/AllergenFilterBar';
import { DietaryPreferencesBar } from '@/features/customer/DietaryPreferencesBar';
import { RecentSearchBar } from '@/features/customer/RecentSearchBar';
import { RecentlyViewedStrip } from '@/features/customer/RecentlyViewedStrip';
import { RestaurantComparisonPanel } from '@/features/customer/RestaurantComparisonPanel';
import { TrendingFoodSection } from '@/features/customer/TrendingFoodSection';
import { getAllergenDisclosure, matchesAllergenExclusion } from '@/lib/allergenFilters';
import { DEFAULT_MAX_PRICE, DEFAULT_MIN_PRICE, matchesPriceRange } from '@/lib/priceRangeFilter';
import { recordViewedDishInList } from '@/lib/recentlyViewed';
import { buildRestaurantComparisons } from '@/lib/restaurantComparison';
import { matchesDietaryPreferences, type DietaryPreference } from '@/lib/dietaryPreferences';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type { Address, FoodItem, PaymentMethod } from '@/types';
import { formatCurrency, formatDateTime } from '@/utils';

export function CustomerDashboardView() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') ?? 'discover';

  const { user, updateCurrentUser } = useAuthStore();
  const {
    restaurants,
    foodItems,
    orders,
    addresses,
    coupons,
    cart,
    appliedCouponCode,
    loyaltyPoints,
    loyaltyRewards,
    favoriteRestaurantIds,
    favoriteFoodIds,
    notifications,
    reviews,
    settings,
    updateCartQuantity,
    removeFromCart,
    applyCoupon,
    placeOrder,
    reorderFromOrder,
    toggleFavoriteRestaurant,
    toggleFavoriteFood,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    redeemLoyaltyReward,
    submitReview,
    markNotificationRead,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [minPrice, setMinPrice] = useState(DEFAULT_MIN_PRICE);
  const [maxPrice, setMaxPrice] = useState(DEFAULT_MAX_PRICE);
  const [minRating, setMinRating] = useState(0);
  const [dietaryPrefs, setDietaryPrefs] = useState<DietaryPreference[]>([]);
  const [excludedAllergens, setExcludedAllergens] = useState<string[]>([]);
  const [hideUnknownAllergens, setHideUnknownAllergens] = useState(false);
  const [apiCatalogCounts, setApiCatalogCounts] = useState<{ restaurants: number; items: number } | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [selectedRestId, setSelectedRestId] = useState<string | null>(null);
  const [compareRestIds, setCompareRestIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);

  const rvUserId = user?.id ?? 'user-customer-1';
  const rvStorageKey = `bitebridge_recently_viewed_${rvUserId}`;

  useEffect(() => {
    try {
      const cached = localStorage.getItem(rvStorageKey);
      if (cached) setRecentlyViewedIds(JSON.parse(cached) as string[]);
    } catch {
      // ignore
    }
    fetch('/api/customer/recently-viewed', { headers: { 'x-user-id': rvUserId } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.foodItemIds) && data.foodItemIds.length > 0) {
          setRecentlyViewedIds(data.foodItemIds);
          localStorage.setItem(rvStorageKey, JSON.stringify(data.foodItemIds));
        }
      })
      .catch(() => {});
  }, [rvStorageKey, rvUserId]);

  useEffect(() => {
    if (!selectedFood) return;
    setRecentlyViewedIds((prev) => {
      const next = recordViewedDishInList(prev, selectedFood.id);
      try {
        localStorage.setItem(rvStorageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    fetch('/api/customer/recently-viewed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': rvUserId },
      body: JSON.stringify({ foodItemId: selectedFood.id }),
    }).catch(() => {});
  }, [selectedFood, rvStorageKey, rvUserId]);

  // Checkout state
  const [couponInput, setCouponInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: '',
    street: '',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560038',
    type: 'home' as Address['type'],
  });

  // Review Modal state
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profilePhone, setProfilePhone] = useState(user?.phone ?? '');

  const userAddresses = addresses.filter((a) => a.userId === (user?.id ?? 'user-customer-1'));
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    userAddresses.find((a) => a.isDefault)?.id ?? userAddresses[0]?.id ?? ''
  );

  const myOrders = orders.filter((o) => o.customerId === (user?.id ?? 'user-customer-1') || o.customerId === 'user-customer-1');
  const activeOrders = myOrders.filter((o) => !['delivered', 'cancelled', 'refunded'].includes(o.status));
  const pastOrders = myOrders.filter((o) => ['delivered', 'cancelled', 'refunded'].includes(o.status));
  const myNotifs = notifications.filter((n) => n.userId === (user?.id ?? 'user-customer-1'));

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      cuisine: selectedCuisine,
      minPrice: String(minPrice),
      maxPrice: String(maxPrice),
      minRating: String(minRating),
    });
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedRestId) params.set('restaurantId', selectedRestId);

    fetch(`/api/customer/catalog?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setApiCatalogCounts({ restaurants: data.totalRestaurants, items: data.totalItems });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [selectedCuisine, minPrice, maxPrice, minRating, searchQuery, selectedRestId]);

  const cuisines = useMemo(() => {
    const s = new Set<string>(['All']);
    restaurants.forEach((r) => r.cuisine.forEach((c) => s.add(c)));
    return Array.from(s);
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      if (selectedCuisine !== 'All' && !r.cuisine.includes(selectedCuisine)) return false;
      if (r.rating < minRating) return false;
      if (selectedRestId && r.id !== selectedRestId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return r.name.toLowerCase().includes(q) || r.cuisine.some((c) => c.toLowerCase().includes(q));
      }
      return true;
    });
  }, [restaurants, selectedCuisine, minRating, selectedRestId, searchQuery]);

  const filteredFoods = useMemo(() => {
    return foodItems.filter((f) => {
      if (selectedRestId && f.restaurantId !== selectedRestId) return false;
      if (!matchesPriceRange(f.price, minPrice, maxPrice)) return false;
      if (f.rating < minRating) return false;
      if (!matchesDietaryPreferences(f, dietaryPrefs, restaurants)) return false;
      if (!matchesAllergenExclusion(f, excludedAllergens, hideUnknownAllergens)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [foodItems, selectedRestId, minPrice, maxPrice, minRating, dietaryPrefs, excludedAllergens, hideUnknownAllergens, restaurants, searchQuery]);

  const comparisonRows = useMemo(
    () => buildRestaurantComparisons(restaurants, foodItems, compareRestIds),
    [restaurants, foodItems, compareRestIds]
  );

  const toggleCompareRestaurant = (restId: string) => {
    setCompareRestIds((prev) => {
      if (prev.includes(restId)) return prev.filter((id) => id !== restId);
      if (prev.length >= 3) {
        toast.info('Compare up to 3 restaurants at once.');
        return prev;
      }
      return [...prev, restId];
    });
  };

  // Cart Totals
  const cartSubtotal = cart.reduce((sum, item) => {
    const addon = (item.foodItem.customizations ?? []).reduce((aSum, c) => {
      const sel = item.customizations.find((s) => s.customizationId === c.id);
      if (!sel) return aSum;
      return aSum + c.options.filter((o) => sel.optionIds.includes(o.id)).reduce((os, o) => os + o.price, 0);
    }, 0);
    return sum + (item.foodItem.price + addon) * item.quantity;
  }, 0);

  const activeCoupon = appliedCouponCode ? coupons.find((c) => c.code === appliedCouponCode) : undefined;
  let cartDiscount = 0;
  let deliveryFee = cartSubtotal === 0 ? 0 : cartSubtotal >= settings.freeDeliveryThreshold ? 0 : settings.baseDeliveryFee;
  if (activeCoupon && cartSubtotal >= activeCoupon.minimumOrder) {
    if (activeCoupon.type === 'fixed') cartDiscount = activeCoupon.value;
    else if (activeCoupon.type === 'percentage') {
      cartDiscount = Math.round((cartSubtotal * activeCoupon.value) / 100);
      if (activeCoupon.maximumDiscount) cartDiscount = Math.min(cartDiscount, activeCoupon.maximumDiscount);
    } else if (activeCoupon.type === 'free_delivery') {
      deliveryFee = 0;
    }
  }
  const cartTax = Math.round(cartSubtotal * (settings.gstRate / 100));
  const cartTotal = Math.max(0, cartSubtotal + deliveryFee + cartTax - cartDiscount);

  const navItems: SidebarNavItem[] = [
    { id: 'discover', label: 'Discover & Menu', icon: <Compass className="h-4 w-4" /> },
    { id: 'cart', label: 'Cart & Checkout', icon: <ShoppingBag className="h-4 w-4" />, badge: cart.reduce((s, c) => s + c.quantity, 0) },
    { id: 'orders', label: 'Live Orders', icon: <Utensils className="h-4 w-4" />, badge: activeOrders.length },
    { id: 'history', label: 'Order History', icon: <History className="h-4 w-4" /> },
    { id: 'favorites', label: 'Favorites', icon: <Heart className="h-4 w-4" /> },
    { id: 'addresses', label: 'Addresses', icon: <MapPin className="h-4 w-4" /> },
    {
      id: 'reviews',
      label: 'Ratings & Reviews',
      icon: <Star className="h-4 w-4" />,
      badge: pastOrders.filter((o) => o.status === 'delivered' && !o.rating).length,
    },
    { id: 'rewards', label: 'Loyalty & Rewards', icon: <Award className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: myNotifs.filter((n) => !n.isRead).length },
    { id: 'settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const handleCheckout = () => {
    const addr = userAddresses.find((a) => a.id === selectedAddressId) ?? userAddresses[0];
    if (!addr) {
      toast.error('Please add a delivery address first.');
      setAddressModalOpen(true);
      return;
    }
    const res = placeOrder({
      customerId: user?.id ?? 'user-customer-1',
      address: addr,
      paymentMethod,
      specialInstructions: deliveryNotes.trim() || undefined,
    });
    if (res.ok) {
      toast.success(res.message);
      setDeliveryNotes('');
      setActiveTab('orders');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <DashboardLayout
      requiredRole="customer"
      title={`Welcome back, ${user?.name.split(' ')[0] ?? 'Diner'}`}
      subtitle="Discover kitchens, customize dishes, checkout with simulated INR payments, and track orders live."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {/* Top KPI Row */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Active Orders" value={activeOrders.length} subtitle="Live kitchen & rider sync" icon={<Utensils className="h-5 w-5" />} accent="orange" />
        <KPICard title="Cart Total" value={formatCurrency(cartTotal)} subtitle={`${cart.reduce((s, c) => s + c.quantity, 0)} items in bag`} icon={<ShoppingBag className="h-5 w-5" />} accent="green" />
        <KPICard title="BitePoints" value={loyaltyPoints} subtitle="Redeemable for vouchers" icon={<Award className="h-5 w-5" />} accent="gold" />
        <KPICard title="Completed Orders" value={pastOrders.filter((o) => o.status === 'delivered').length} subtitle="Verified deliveries" icon={<History className="h-5 w-5" />} accent="navy" />
      </div>

      {/* Discover & Menu */}
      {activeTab === 'discover' && (
        <div className="space-y-6">
          <RecentSearchBar
            userId={user?.id ?? 'user-customer-1'}
            currentQuery={searchQuery}
            onSelectQuery={setSearchQuery}
          />
          <DietaryPreferencesBar
            userId={user?.id ?? 'user-customer-1'}
            selected={dietaryPrefs}
            onChange={setDietaryPrefs}
          />
          <AllergenFilterBar
            excluded={excludedAllergens}
            hideUnknown={hideUnknownAllergens}
            onChangeExcluded={setExcludedAllergens}
            onChangeHideUnknown={setHideUnknownAllergens}
          />
          <AiMealConcierge
            foodItems={foodItems}
            restaurants={restaurants}
            onSelectFood={(item) => setSelectedFood(item)}
          />
          <TrendingFoodSection
            foodItems={foodItems}
            orders={orders}
            restaurants={restaurants}
            onSelectFood={(item) => setSelectedFood(item)}
          />
          <RecentlyViewedStrip
            foodIds={recentlyViewedIds}
            foodItems={foodItems}
            restaurants={restaurants}
            onSelectFood={(item) => setSelectedFood(item)}
            onRemoveOne={(id) => {
              const next = recentlyViewedIds.filter((x) => x !== id);
              setRecentlyViewedIds(next);
              try {
                localStorage.setItem(rvStorageKey, JSON.stringify(next));
              } catch {
                // ignore
              }
              fetch(`/api/customer/recently-viewed?foodItemId=${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: { 'x-user-id': rvUserId },
              }).catch(() => {});
            }}
            onClearAll={() => {
              setRecentlyViewedIds([]);
              try {
                localStorage.removeItem(rvStorageKey);
              } catch {
                // ignore
              }
              fetch('/api/customer/recently-viewed', {
                method: 'DELETE',
                headers: { 'x-user-id': rvUserId },
              }).catch(() => {});
            }}
          />
          {/* Category Pills & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              {cuisines.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setSelectedCuisine(c);
                    setSelectedRestId(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selectedCuisine === c
                      ? 'bg-[#F97316] text-white'
                      : 'bg-orange-50/70 text-slate-700 hover:bg-orange-100 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <label className="flex items-center gap-1.5">
                <span>Min ₹</span>
                <input
                  type="number"
                  min={0}
                  max={maxPrice}
                  step={25}
                  value={minPrice}
                  onChange={(e) => setMinPrice(Math.max(0, Math.min(Number(e.target.value) || 0, maxPrice)))}
                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-2">
                <span>Max ₹{maxPrice}</span>
                <input
                  type="range"
                  min={Math.max(150, minPrice)}
                  max={1000}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                  className="accent-[#F97316]"
                />
              </label>
              {(minPrice !== DEFAULT_MIN_PRICE || maxPrice !== DEFAULT_MAX_PRICE) && (
                <button
                  type="button"
                  onClick={() => {
                    setMinPrice(DEFAULT_MIN_PRICE);
                    setMaxPrice(DEFAULT_MAX_PRICE);
                  }}
                  className="text-[11px] font-semibold text-[#F97316] hover:underline"
                >
                  Reset Price
                </button>
              )}
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value={0}>All Ratings</option>
                <option value={4.5}>4.5★+</option>
                <option value={4.8}>4.8★+</option>
              </select>
              {apiCatalogCounts && (
                <span className="rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-medium text-[#F97316] dark:bg-orange-500/15">
                  {apiCatalogCounts.restaurants} kitchens • {apiCatalogCounts.items} dishes
                </span>
              )}
            </div>
          </div>

          {/* Restaurant Discovery */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                Restaurants {selectedRestId ? '(Filtered Menu Below)' : ''}
              </h2>
              {selectedRestId && (
                <button type="button" onClick={() => setSelectedRestId(null)} className="text-xs font-bold text-[#F97316] hover:underline">
                  Show All Restaurants
                </button>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRestaurants.map((rest) => {
                const isFav = favoriteRestaurantIds.includes(rest.id);
                return (
                  <div
                    key={rest.id}
                    className={`overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition dark:bg-slate-900 ${
                      selectedRestId === rest.id ? 'border-[#F97316] ring-2 ring-orange-500/20' : 'border-orange-100 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                        <SafeImage src={rest.image} alt={rest.name} className="h-full w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-heading text-sm font-bold text-slate-900 dark:text-white">{rest.name}</h3>
                          <button type="button" onClick={() => toggleFavoriteRestaurant(rest.id)} aria-label="Favorite restaurant">
                            <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                          </button>
                        </div>
                        <p className="truncate text-xs text-slate-500">{rest.cuisine.join(' • ')}</p>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#16A34A]">★ {rest.rating}</span>
                          <span className="text-slate-500">{rest.deliveryTime} mins • Fee {formatCurrency(rest.deliveryFee)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedRestId(selectedRestId === rest.id ? null : rest.id)}
                        className="flex-1 rounded-xl bg-orange-50 py-2 text-xs font-bold text-[#F97316] hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
                      >
                        {selectedRestId === rest.id ? 'Viewing Menu (Clear)' : 'Browse Menu'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompareRestaurant(rest.id)}
                        className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                          compareRestIds.includes(rest.id)
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-slate-200 text-slate-600 hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {compareRestIds.includes(rest.id) ? 'Comparing' : 'Compare'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <RestaurantComparisonPanel
            rows={comparisonRows}
            onRemove={(id) => setCompareRestIds((prev) => prev.filter((x) => x !== id))}
            onClear={() => setCompareRestIds([])}
          />

          {/* Menu Items */}
          <div>
            <h2 className="mb-3 font-heading text-lg font-bold text-slate-900 dark:text-white">Popular Dishes</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredFoods.map((item) => {
                const isFav = favoriteFoodIds.includes(item.id);
                const rest = restaurants.find((r) => r.id === item.restaurantId);
                return (
                  <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-orange-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <div className="relative h-36 overflow-hidden rounded-xl">
                        <SafeImage src={item.image} alt={item.name} className="h-full w-full" />
                        <button
                          type="button"
                          onClick={() => toggleFavoriteFood(item.id)}
                          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow"
                          aria-label="Favorite dish"
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className={`font-bold ${item.isVeg ? 'text-[#16A34A]' : 'text-rose-600'}`}>
                          {item.isVeg ? '● VEG' : '▲ NON-VEG'}
                        </span>
                        <span className="font-semibold text-amber-600">★ {item.rating}</span>
                      </div>
                      <h3 className="mt-1 font-heading text-sm font-bold text-slate-900 dark:text-white">{item.name}</h3>
                      <p className="text-xs text-[#F97316]">{rest?.name}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                      {(() => {
                        const disclosure = getAllergenDisclosure(item);
                        return (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {disclosure.status === 'declared'
                              ? `Declared allergens: ${disclosure.allergens.join(', ')}`
                              : 'Allergen info: Not declared (unverified)'}
                          </p>
                        );
                      })()}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      <span className="font-heading text-base font-bold text-slate-900 dark:text-white">{formatCurrency(item.price)}</span>
                      <button
                        type="button"
                        disabled={!item.isAvailable}
                        onClick={() => setSelectedFood(item)}
                        className="rounded-xl bg-[#F97316] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
                      >
                        {item.isAvailable ? '+ Customize & Add' : 'Unavailable'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Cart & Checkout */}
      {activeTab === 'cart' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">Your Cart</h2>
              {cart.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Your cart is empty"
                    description="Add delicious dishes from Discover & Menu to start an order."
                    action={
                      <button
                        type="button"
                        onClick={() => setActiveTab('discover')}
                        className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
                      >
                        Browse Menu
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {cart.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                          <SafeImage src={c.foodItem.image} alt={c.foodItem.name} className="h-full w-full" />
                        </div>
                        <div>
                          <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">{c.foodItem.name}</h3>
                          <p className="text-xs text-slate-500">{formatCurrency(c.foodItem.price)} each</p>
                          {c.specialInstructions && <p className="mt-0.5 text-[11px] italic text-slate-400">Note: {c.specialInstructions}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 rounded-xl border border-orange-200 px-1.5 py-1 dark:border-slate-700">
                          <button type="button" onClick={() => updateCartQuantity(c.id, c.quantity - 1)} className="p-1" aria-label="Decrease">
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold">{c.quantity}</span>
                          <button type="button" onClick={() => updateCartQuantity(c.id, c.quantity + 1)} className="p-1" aria-label="Increase">
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button type="button" onClick={() => removeFromCart(c.id)} className="text-rose-500 hover:text-rose-700" aria-label="Remove item">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Delivery Address & Payment */}
            <div className="rounded-2xl border border-orange-100 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Delivery Address</h3>
                <button type="button" onClick={() => setAddressModalOpen(true)} className="text-xs font-bold text-[#F97316] hover:underline">
                  + Add Address
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {userAddresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                      selectedAddressId === addr.id
                        ? 'border-[#F97316] bg-orange-50/70 dark:bg-orange-500/10'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                      <input
                        type="radio"
                        name="checkoutAddr"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-[#F97316]"
                      />
                      {addr.label}
                    </div>
                    <p className="mt-1 text-slate-500">{addr.street}, {addr.city} - {addr.pincode}</p>
                  </label>
                ))}
              </div>

              <div>
                <h3 className="mb-2 font-heading text-base font-bold">Simulated Payment Method</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(['upi', 'card', 'wallet', 'cod'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold uppercase transition ${
                        paymentMethod === method
                          ? 'border-[#16A34A] bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CreditCard className="h-3.5 w-3.5" /> {method}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Delivery instructions for rider (optional)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">Bill Summary (INR)</h3>

              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (BITE100, FEAST20)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs uppercase outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = applyCoupon(couponInput);
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#F97316]"
                >
                  Apply
                </button>
              </div>
              {appliedCouponCode && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#16A34A] dark:bg-emerald-500/15">
                  <span className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" /> {appliedCouponCode} applied</span>
                  <button type="button" onClick={() => applyCoupon(null)} className="underline">Remove</button>
                </div>
              )}

              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Item Subtotal</span>
                  <span>{formatCurrency(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Delivery Fee</span>
                  <span>{deliveryFee === 0 && cartSubtotal > 0 ? 'FREE' : formatCurrency(deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>GST ({settings.gstRate}%)</span>
                  <span>{formatCurrency(cartTax)}</span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-[#16A34A]">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-3 font-heading text-lg font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                  <span>To Pay</span>
                  <span>{formatCurrency(cartTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleCheckout}
                className="mt-5 w-full rounded-xl bg-[#F97316] py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 transition hover:bg-[#EA580C] disabled:opacity-50"
              >
                Place Simulated Order • {formatCurrency(cartTotal)}
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-400">
                Simulated checkout — order immediately appears in Restaurant & Finance dashboards.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Active Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {activeOrders.length === 0 ? (
            <EmptyState
              title="No active orders right now"
              description="Place a new order from Discover & Menu to watch the live 10-role workflow in action."
              action={
                <button type="button" onClick={() => setActiveTab('discover')} className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white">
                  Order Food
                </button>
              }
            />
          ) : (
            activeOrders.map((ord) => {
              const rest = restaurants.find((r) => r.id === ord.restaurantId);
              return (
                <div key={ord.id} className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-base font-bold text-slate-900 dark:text-white">{ord.orderNumber}</span>
                        <StatusBadge status={ord.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {rest?.name} • Placed {formatDateTime(ord.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {ord.otp && (
                        <div className="rounded-xl bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                          Delivery OTP: <span className="font-mono text-sm">{ord.otp}</span>
                        </div>
                      )}
                      <span className="font-heading text-lg font-bold text-[#F97316]">{formatCurrency(ord.total)}</span>
                    </div>
                  </div>
                  <div className="my-5">
                    <OrderTimeline status={ord.status} />
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                    {ord.items.map((it) => (
                      <span key={it.id} className="rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                        {it.quantity}× {it.foodItem.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Order History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {pastOrders.map((ord) => {
            const rest = restaurants.find((r) => r.id === ord.restaurantId);
            return (
              <div key={ord.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold">{ord.orderNumber}</span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {rest?.name} • {ord.items.map((i) => `${i.quantity}× ${i.foodItem.name}`).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{formatDateTime(ord.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-heading text-base font-bold">{formatCurrency(ord.total)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const res = reorderFromOrder(ord.id);
                      if (res.ok) {
                        toast.success(res.message);
                        setActiveTab('cart');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-[#F97316] hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reorder
                  </button>
                  {ord.status === 'delivered' && !ord.rating && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewOrderId(ord.id);
                        setReviewRating(5);
                        setReviewComment('');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Star className="h-3.5 w-3.5 text-[#FACC15]" /> Rate
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Favorites */}
      {activeTab === 'favorites' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Favourite Restaurants</h2>
            <div className="mt-4 space-y-3">
              {restaurants
                .filter((r) => favoriteRestaurantIds.includes(r.id))
                .map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-sm">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.cuisine.join(' • ')}</p>
                    </div>
                    <button type="button" onClick={() => toggleFavoriteRestaurant(r.id)} className="text-rose-500" aria-label="Unfavorite">
                      <Heart className="h-4 w-4 fill-rose-500" />
                    </button>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Favourite Dishes</h2>
            <div className="mt-4 space-y-3">
              {foodItems
                .filter((f) => favoriteFoodIds.includes(f.id))
                .map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-sm">{f.name}</p>
                      <p className="text-xs text-slate-500">{formatCurrency(f.price)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedFood(f)}
                        className="rounded-lg bg-[#F97316] px-2.5 py-1 text-xs font-bold text-white"
                      >
                        Add
                      </button>
                      <button type="button" onClick={() => toggleFavoriteFood(f.id)} className="text-rose-500" aria-label="Unfavorite dish">
                        <Heart className="h-4 w-4 fill-rose-500" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Addresses */}
      {activeTab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => setAddressModalOpen(true)}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add New Address
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {userAddresses.map((addr) => (
              <div key={addr.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-bold">{addr.label}</span>
                  {addr.isDefault && <StatusBadge status="active" label="Default" />}
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                </p>
                <div className="mt-4 flex gap-3 text-xs font-semibold">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => {
                        setDefaultAddress(user?.id ?? 'user-customer-1', addr.id);
                        toast.success('Default address updated');
                      }}
                      className="text-[#16A34A] hover:underline"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      deleteAddress(addr.id);
                      toast.success('Address removed');
                    }}
                    className="text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ratings & Reviews */}
      {activeTab === 'reviews' && (
        <ReviewsAndLoyaltySection
          reviews={reviews}
          restaurants={restaurants}
          pastOrders={pastOrders}
          loyaltyPoints={loyaltyPoints}
          currentUserId={user?.id ?? 'user-customer-1'}
          onRateOrder={(orderId) => {
            setReviewOrderId(orderId);
            setReviewRating(5);
            setReviewComment('');
          }}
          onOpenRewards={() => setActiveTab('rewards')}
        />
      )}

      {/* Loyalty Rewards */}
      {activeTab === 'rewards' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-gradient-to-r from-[#F97316] to-[#16A34A] p-6 text-white shadow-lg">
            <p className="text-xs font-bold uppercase tracking-wider opacity-90">BiteRewards Balance</p>
            <p className="mt-1 font-heading text-4xl font-extrabold">{loyaltyPoints} pts</p>
            <p className="mt-1 text-xs opacity-90">Earn 1 point per ₹20 spent on BiteBridge orders.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {loyaltyRewards.map((r) => (
              <div key={r.id} className="flex flex-col justify-between rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">{r.pointsRequired} pts</span>
                  <h3 className="mt-3 font-heading text-base font-bold">{r.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{r.description}</p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(r.isRedeemed) || loyaltyPoints < r.pointsRequired}
                  onClick={() => {
                    const res = redeemLoyaltyReward(r.id);
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  }}
                  className="mt-4 rounded-xl bg-[#0F172A] py-2.5 text-xs font-bold text-white hover:bg-[#F97316] disabled:opacity-40"
                >
                  {r.isRedeemed ? 'Redeemed' : 'Redeem Reward'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notifications */}
      {activeTab === 'notifications' && (
        <div className="space-y-3">
          {myNotifs.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                n.isRead
                  ? 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : 'border-orange-200 bg-orange-50/70 dark:border-orange-500/30 dark:bg-orange-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-heading text-sm font-bold">{n.title}</h4>
                <span className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Profile & Settings */}
      {activeTab === 'settings' && (
        <div className="max-w-xl rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Profile & Preferences</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Full Name</label>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Mobile Phone</label>
              <input
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                updateCurrentUser({ name: profileName, phone: profilePhone });
                toast.success('Profile updated!');
              }}
              className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#EA580C]"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      <FoodItemModal item={selectedFood} open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} />

      <Modal open={addressModalOpen} onClose={() => setAddressModalOpen(false)} title="Add Delivery Address">
        <div className="space-y-3">
          <input
            placeholder="Label (e.g. Home - Indiranagar)"
            value={newAddr.label}
            onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            placeholder="Street Address"
            value={newAddr.street}
            onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="City"
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Pincode"
              value={newAddr.pincode}
              onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newAddr.label || !newAddr.street) {
                toast.error('Please enter label and street.');
                return;
              }
              const created = addAddress({
                ...newAddr,
                userId: user?.id ?? 'user-customer-1',
                isDefault: userAddresses.length === 0,
              });
              setSelectedAddressId(created.id);
              setAddressModalOpen(false);
              toast.success('Address added!');
            }}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            Save Address
          </button>
        </div>
      </Modal>

      <Modal open={Boolean(reviewOrderId)} onClose={() => setReviewOrderId(null)} title="Rate Your Meal">
        <div className="space-y-4">
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewRating(star)}
                className={`rounded-xl px-3 py-2 text-sm font-bold ${
                  star <= reviewRating ? 'bg-[#FACC15] text-slate-900' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {star}★
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Share your feedback about food quality and packaging..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => {
              const ord = orders.find((o) => o.id === reviewOrderId);
              if (!ord) return;
              submitReview({
                userId: user?.id ?? 'user-customer-1',
                userName: user?.name ?? 'Aarav Sharma',
                restaurantId: ord.restaurantId,
                orderId: ord.id,
                rating: reviewRating,
                comment: reviewComment || 'Great meal!',
              });
              setReviewOrderId(null);
              toast.success('Thank you for reviewing!');
            }}
            className="w-full rounded-xl bg-[#16A34A] py-2.5 text-sm font-bold text-white"
          >
            Submit Review
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
