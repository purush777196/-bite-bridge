'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  ChefHat,
  Clock,
  Copy,
  Download,
  Edit3,
  IndianRupee,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Trophy,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard, EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { OrdersBarChart, RevenueAreaChart } from '@/components/charts/Charts';
import { MenuScheduleModal, formatAvailabilitySchedule } from './MenuScheduleModal';
import { BulkPriceUpdateModal } from './BulkPriceUpdateModal';
import { ManageAddonsModal } from './ManageAddonsModal';
import { HolidayManagementSection, getActiveHoliday } from './HolidayManagementSection';
import { ComboMealsSection } from './ComboMealsSection';
import { SpecialMenusSection } from './SpecialMenusSection';
import { HappyHourDiscountsSection } from './HappyHourDiscountsSection';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type {
  AllergenInfoStatus,
  DietaryLabel,
  FoodAllergen,
  FoodCustomization,
  FoodItem,
  Order,
} from '@/types';
import { exportToCSV, formatCurrency, formatDateTime, generateId } from '@/utils';

const DIETARY_LABELS: DietaryLabel[] = [
  'Vegetarian',
  'Non-Vegetarian',
  'Vegan',
  'Eggless',
  'Gluten-Free',
  'Dairy-Free',
  'Jain Food',
];

const DIETARY_BADGE_STYLES: Record<DietaryLabel, string> = {
  Vegetarian: 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300',
  'Non-Vegetarian': 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  Vegan: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
  Eggless: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  'Gluten-Free': 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  'Dairy-Free': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  'Jain Food': 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300',
};

function getItemDietaryLabels(item: FoodItem): DietaryLabel[] {
  if (item.dietaryLabels && item.dietaryLabels.length > 0) return item.dietaryLabels;
  return [item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'];
}

function validateDietaryLabels(labels: DietaryLabel[]): string | null {
  if (labels.includes('Non-Vegetarian')) {
    const conflicts: DietaryLabel[] = ['Vegetarian', 'Vegan', 'Eggless', 'Jain Food'];
    const found = conflicts.find((c) => labels.includes(c));
    if (found) {
      return `Contradictory dietary labels: Non-Vegetarian cannot be combined with ${found}.`;
    }
  }
  return null;
}

const ALLERGEN_OPTIONS: FoodAllergen[] = [
  'Milk',
  'Eggs',
  'Peanuts',
  'Tree Nuts',
  'Wheat',
  'Soy',
  'Fish',
  'Shellfish',
  'Sesame',
];

const LEGACY_ALLERGEN_MAP: Record<string, string> = {
  Dairy: 'Milk',
  Nuts: 'Tree Nuts',
  Gluten: 'Wheat',
};

function normalizeAllergenList(list?: string[]): string[] {
  if (!list) return [];
  return Array.from(new Set(list.map((a) => LEGACY_ALLERGEN_MAP[a] ?? a)));
}

function getItemAllergenInfo(item: FoodItem): {
  status: AllergenInfoStatus;
  allergens: string[];
  crossContaminationWarning: string;
} {
  const allergens = normalizeAllergenList(item.allergens);
  const crossContaminationWarning = item.crossContaminationWarning?.trim() ?? '';
  const status: AllergenInfoStatus =
    item.allergenInfoStatus ?? (allergens.length > 0 || crossContaminationWarning.length > 0 ? 'declared' : 'not_provided');
  return { status, allergens, crossContaminationWarning };
}

const SALES_SERIES = [
  { label: 'Mon', revenue: 18400, orders: 34 },
  { label: 'Tue', revenue: 21200, orders: 41 },
  { label: 'Wed', revenue: 19800, orders: 37 },
  { label: 'Thu', revenue: 26500, orders: 49 },
  { label: 'Fri', revenue: 34200, orders: 64 },
  { label: 'Sat', revenue: 41800, orders: 79 },
  { label: 'Sun', revenue: 38900, orders: 72 },
];

export function RestaurantDashboardView() {
  const { user } = useAuthStore();
  const {
    restaurants,
    categories,
    foodItems,
    orders,
    inventory,
    kitchenStaff,
    coupons,
    reviews,
    restaurantAcceptOrder,
    restaurantRejectOrder,
    addFoodItem,
    updateFoodItem,
    deleteFoodItem,
    toggleFoodAvailability,
    toggleFoodFeatured,
    updateFoodFeaturedPriority,
    updateFoodAvailabilitySchedule,
    bulkUpdateFoodPrices,
    updateFoodCustomizations,
    addCategory,
    deleteCategory,
    updateInventoryQuantity,
    updateInventoryThreshold,
    addInventoryItem,
    addKitchenStaff,
    updateKitchenStaffStatus,
    updateRestaurantProfile,
    replyToReview,
    addCoupon,
  } = usePlatformStore();

  const myRestaurant = restaurants.find((r) => r.ownerId === user?.id) ?? restaurants[0];
  const restId = myRestaurant.id;
  const activeHoliday = getActiveHoliday(myRestaurant.holidays);

  const [activeTab, setActiveTab] = useState('overview');
  const [orderFilter, setOrderFilter] = useState<'all' | 'incoming' | 'active' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Menu Item Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [scheduleItemId, setScheduleItemId] = useState<string | null>(null);
  const [selectedMenuIds, setSelectedMenuIds] = useState<string[]>([]);
  const [menuFilter, setMenuFilter] = useState<'all' | 'featured' | 'bestsellers'>('all');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryLabel>('all');
  const [allergenFilter, setAllergenFilter] = useState<'all' | 'not_provided' | 'declared_any' | FoodAllergen>('all');
  const [menuSalesSort, setMenuSalesSort] = useState<'default' | 'highest' | 'lowest'>('default');
  const [salesWindow, setSalesWindow] = useState<'7d' | '30d' | 'all'>('30d');
  const [referenceNow] = useState(() => Date.now());
  const [bulkPriceModalOpen, setBulkPriceModalOpen] = useState(false);
  const [addonsItemId, setAddonsItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: 299,
    categoryId: categories.find((c) => c.restaurantId === restId)?.id ?? 'cat-1',
    isVeg: true,
    dietaryLabels: ['Vegetarian'] as DietaryLabel[],
    allergenInfoStatus: 'not_provided' as AllergenInfoStatus,
    allergens: [] as string[],
    crossContaminationWarning: '',
    isAvailable: true,
    preparationTime: 15,
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&auto=format&fit=crop&q=80',
    customizations: [] as FoodCustomization[],
  });

  const [newCatName, setNewCatName] = useState('');
  const [newInv, setNewInv] = useState({ name: '', category: 'Spices', unit: 'kg', quantity: 10, minThreshold: 5 });
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'alerts' | 'low_stock' | 'out_of_stock'>('all');
  const [newStaff, setNewStaff] = useState({ name: '', role: 'Line Cook' as const, shift: 'Morning' as const, phone: '9845000111' });
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [newOffer, setNewOffer] = useState({ code: '', name: '', value: 15, minimumOrder: 299 });

  // Restaurant profile edit
  const [profileForm, setProfileForm] = useState({
    name: myRestaurant.name,
    description: myRestaurant.description,
    deliveryTime: myRestaurant.deliveryTime,
    minimumOrder: myRestaurant.minimumOrder,
    isOpen: myRestaurant.isOpen,
  });

  const restOrders = useMemo(
    () => orders.filter((o) => o.restaurantId === restId || restId === 'rest-1'),
    [orders, restId]
  );
  const incomingOrders = restOrders.filter((o) => o.status === 'pending');
  const activeOrders = restOrders.filter((o) => ['confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery'].includes(o.status));
  const completedOrders = restOrders.filter((o) => o.status === 'delivered');
  const cancelledOrders = restOrders.filter((o) => ['cancelled', 'refunded'].includes(o.status));

  const visibleOrders = useMemo(() => {
    switch (orderFilter) {
      case 'incoming':
        return incomingOrders;
      case 'active':
        return activeOrders;
      case 'completed':
        return completedOrders;
      case 'cancelled':
        return cancelledOrders;
      default:
        return restOrders;
    }
  }, [orderFilter, incomingOrders, activeOrders, completedOrders, cancelledOrders, restOrders]);

  const restMenu = foodItems.filter((f) => f.restaurantId === restId);
  const featuredMenuCount = restMenu.filter((f) => f.isFeatured && f.isAvailable).length;

  // Compute units sold strictly from completed (delivered) orders, excluding cancelled/refunded
  const { unitsSoldMap, bestsellerRankMap, hasSalesData } = useMemo(() => {
    const cutoffMs =
      salesWindow === '7d'
        ? referenceNow - 7 * 86400000
        : salesWindow === '30d'
        ? referenceNow - 30 * 86400000
        : 0;

    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      if (o.restaurantId !== restId) return;
      if (o.status !== 'delivered') return;
      const orderTs = new Date(o.actualDeliveryTime ?? o.createdAt).getTime();
      if (cutoffMs > 0 && (Number.isNaN(orderTs) || orderTs < cutoffMs)) return;
      o.items.forEach((it) => {
        counts[it.foodItemId] = (counts[it.foodItemId] ?? 0) + it.quantity;
      });
    });

    const topFive = restMenu
      .filter((item) => item.isAvailable && (counts[item.id] ?? 0) > 0)
      .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.name.localeCompare(b.name))
      .slice(0, 5);

    const rankMap: Record<string, number> = {};
    topFive.forEach((item, idx) => {
      rankMap[item.id] = idx + 1;
    });

    const totalUnits = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { unitsSoldMap: counts, bestsellerRankMap: rankMap, hasSalesData: totalUnits > 0 };
  }, [orders, restId, restMenu, salesWindow, referenceNow]);

  const bestsellerCount = Object.keys(bestsellerRankMap).length;

  const visibleMenu = useMemo(() => {
    let base = restMenu;
    if (menuFilter === 'featured') {
      base = restMenu.filter((f) => f.isFeatured && f.isAvailable);
    } else if (menuFilter === 'bestsellers') {
      base = restMenu.filter((f) => Boolean(bestsellerRankMap[f.id]));
    }
    if (dietaryFilter !== 'all') {
      base = base.filter((f) => getItemDietaryLabels(f).includes(dietaryFilter));
    }
    if (allergenFilter !== 'all') {
      base = base.filter((f) => {
        const info = getItemAllergenInfo(f);
        if (allergenFilter === 'not_provided') return info.status === 'not_provided';
        if (allergenFilter === 'declared_any') return info.status === 'declared';
        return info.status === 'declared' && info.allergens.includes(allergenFilter);
      });
    }

    if (menuSalesSort === 'highest') {
      return [...base].sort(
        (a, b) => (unitsSoldMap[b.id] ?? 0) - (unitsSoldMap[a.id] ?? 0)
      );
    }
    if (menuSalesSort === 'lowest') {
      return [...base].sort(
        (a, b) => (unitsSoldMap[a.id] ?? 0) - (unitsSoldMap[b.id] ?? 0)
      );
    }
    if (menuFilter === 'featured') {
      return [...base].sort((a, b) => (a.featuredPriority ?? 99) - (b.featuredPriority ?? 99));
    }
    if (menuFilter === 'bestsellers') {
      return [...base].sort(
        (a, b) => (bestsellerRankMap[a.id] ?? 99) - (bestsellerRankMap[b.id] ?? 99)
      );
    }
    return base;
  }, [restMenu, menuFilter, dietaryFilter, allergenFilter, menuSalesSort, bestsellerRankMap, unitsSoldMap]);
  const restCategories = categories.filter((c) => c.restaurantId === restId);
  const restInventory = inventory.filter((i) => i.restaurantId === restId);
  const lowStockItems = restInventory.filter((i) => i.status === 'low_stock');
  const outOfStockItems = restInventory.filter((i) => i.status === 'out_of_stock');
  const alertInventoryItems = restInventory.filter((i) => i.status !== 'in_stock');
  const visibleInventory = restInventory.filter((i) => {
    if (inventoryFilter === 'alerts') return i.status !== 'in_stock';
    if (inventoryFilter === 'low_stock') return i.status === 'low_stock';
    if (inventoryFilter === 'out_of_stock') return i.status === 'out_of_stock';
    return true;
  });
  const restStaff = kitchenStaff.filter((s) => s.restaurantId === restId);
  const restReviews = reviews.filter((r) => r.restaurantId === restId);

  const totalRevenue = restOrders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="h-4 w-4" />, badge: incomingOrders.length },
    { id: 'menu', label: 'Menu & Categories', icon: <Utensils className="h-4 w-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Package className="h-4 w-4" />, badge: restInventory.filter((i) => i.status !== 'in_stock').length },
    { id: 'staff', label: 'Kitchen Staff', icon: <Users className="h-4 w-4" /> },
    { id: 'hours', label: 'Operating Hours', icon: <Clock className="h-4 w-4" /> },
    { id: 'offers', label: 'Offers & Discounts', icon: <Tag className="h-4 w-4" /> },
    { id: 'reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'analytics', label: 'Sales Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'Restaurant Profile', icon: <Settings className="h-4 w-4" /> },
  ];

  const orderColumns: Column<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order',
      render: (o) => (
        <div>
          <p className="font-heading font-bold text-slate-900 dark:text-white">{o.orderNumber}</p>
          <p className="text-xs text-slate-400">{formatDateTime(o.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (o) => (
        <div className="max-w-xs text-xs">
          {o.items.map((it) => `${it.quantity}× ${it.foodItem.name}`).join(', ')}
        </div>
      ),
    },
    { key: 'total', header: 'Amount', render: (o) => <span className="font-bold">{formatCurrency(o.total)}</span> },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (o) =>
        o.status === 'pending' ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const res = restaurantAcceptOrder(o.id, user?.id ?? 'user-restaurant-1');
                if (res.ok) toast.success(res.message);
                else toast.error(res.message);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803D]"
            >
              <Check className="h-3.5 w-3.5" /> Accept
            </button>
            <button
              type="button"
              onClick={() => {
                const res = restaurantRejectOrder(o.id, user?.id ?? 'user-restaurant-1');
                if (res.ok) toast.info(res.message);
                else toast.error(res.message);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <X className="h-3.5 w-3.5" /> Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Routed</span>
        ),
    },
  ];

  const handleDuplicateMenuItem = (item: FoodItem) => {
    const clonedCustomizations: FoodCustomization[] = (item.customizations ?? []).map((group) => ({
      ...group,
      id: generateId('cust-'),
      options: group.options.map((opt) => ({
        ...opt,
        id: generateId('opt-'),
      })),
    }));
    const allergenInfo = getItemAllergenInfo(item);
    setEditingItem(null);
    setItemForm({
      name: `${item.name} (Copy)`,
      description: item.description,
      price: item.price,
      categoryId: item.categoryId,
      isVeg: item.isVeg,
      dietaryLabels: getItemDietaryLabels(item),
      allergenInfoStatus: allergenInfo.status,
      allergens: allergenInfo.allergens,
      crossContaminationWarning: allergenInfo.crossContaminationWarning,
      isAvailable: false,
      preparationTime: item.preparationTime,
      image: item.image,
      customizations: clonedCustomizations,
    });
    setItemModalOpen(true);
  };

  const toggleFormDietaryLabel = (label: DietaryLabel) => {
    const current = itemForm.dietaryLabels;
    const next = current.includes(label)
      ? current.filter((l) => l !== label)
      : [...current, label];
    const conflictError = validateDietaryLabels(next);
    if (conflictError) {
      toast.error(conflictError);
      return;
    }
    const derivedVeg = next.includes('Non-Vegetarian')
      ? false
      : next.some((l) => ['Vegetarian', 'Vegan', 'Jain Food'].includes(l))
      ? true
      : itemForm.isVeg;
    setItemForm({ ...itemForm, dietaryLabels: next, isVeg: derivedVeg });
  };

  const handleSaveMenuItem = () => {
    const trimmedName = itemForm.name.trim();
    if (!trimmedName) {
      toast.error('Dish name is required.');
      return;
    }
    const numericPrice = Number(itemForm.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error('Dish price must be greater than ₹0.');
      return;
    }
    const numericPrep = Number(itemForm.preparationTime);
    if (!Number.isFinite(numericPrep) || numericPrep < 1) {
      toast.error('Preparation time must be at least 1 minute.');
      return;
    }
    const dietaryError = validateDietaryLabels(itemForm.dietaryLabels);
    if (dietaryError) {
      toast.error(dietaryError);
      return;
    }
    const trimmedCrossWarning = itemForm.crossContaminationWarning.trim();
    if (
      itemForm.allergenInfoStatus === 'declared' &&
      itemForm.allergens.length === 0 &&
      !trimmedCrossWarning
    ) {
      toast.error(
        'Select at least one allergen or add a cross-contamination warning, or switch to "Info Not Provided".'
      );
      return;
    }
    const normalizedAllergens =
      itemForm.allergenInfoStatus === 'declared' ? itemForm.allergens : [];
    const savedCrossWarning =
      itemForm.allergenInfoStatus === 'declared' && trimmedCrossWarning
        ? trimmedCrossWarning
        : undefined;
    if (editingItem) {
      updateFoodItem(editingItem.id, {
        ...itemForm,
        name: trimmedName,
        price: numericPrice,
        preparationTime: numericPrep,
        allergens: normalizedAllergens,
        allergenInfoStatus: itemForm.allergenInfoStatus,
        crossContaminationWarning: savedCrossWarning,
      });
      toast.success(`Updated ${trimmedName}`);
    } else {
      addFoodItem({
        restaurantId: restId,
        categoryId: itemForm.categoryId,
        name: trimmedName,
        description: itemForm.description.trim() || 'Chef special house preparation.',
        price: numericPrice,
        image: itemForm.image.trim() || 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&auto=format&fit=crop&q=80',
        isVeg: itemForm.isVeg,
        dietaryLabels: itemForm.dietaryLabels,
        allergens: normalizedAllergens,
        allergenInfoStatus: itemForm.allergenInfoStatus,
        crossContaminationWarning: savedCrossWarning,
        isAvailable: itemForm.isAvailable,
        preparationTime: numericPrep,
        customizations: itemForm.customizations,
        tags: ['House Special'],
      });
      toast.success(`Added ${trimmedName} to menu!`);
    }
    setItemModalOpen(false);
  };

  return (
    <DashboardLayout
      requiredRole="restaurant"
      title={myRestaurant.name}
      subtitle="Manage incoming orders, menu items, stock levels, kitchen team, and INR sales performance."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      headerActions={
        <div className="flex items-center gap-2">
          {activeHoliday && (
            <StatusBadge status="cancelled" label={`Temporarily Closed: ${activeHoliday.name}`} />
          )}
          <button
            type="button"
            onClick={() => {
              exportToCSV(
                `${myRestaurant.name.toLowerCase().replace(/\s+/g, '-')}-orders.csv`,
                restOrders.map((o) => ({
                  orderNumber: o.orderNumber,
                  status: o.status,
                  subtotal: o.subtotal,
                  tax: o.tax,
                  total: o.total,
                  paymentMethod: o.paymentMethod,
                  createdAt: o.createdAt,
                }))
              );
              toast.success('Exported restaurant orders CSV!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316] hover:bg-[#F97316] hover:text-white dark:border-slate-700 dark:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KPICard title="Total Revenue" value={formatCurrency(totalRevenue)} trend={{ value: '+14.2% vs last wk', positive: true }} icon={<IndianRupee className="h-5 w-5" />} accent="orange" />
        <KPICard title="Incoming Orders" value={incomingOrders.length} subtitle="Needs confirmation" icon={<ShoppingBag className="h-5 w-5" />} accent="gold" />
        <KPICard title="Active in Kitchen" value={activeOrders.length} subtitle="Preparing / Ready / Dispatch" icon={<ChefHat className="h-5 w-5" />} accent="green" />
        <KPICard title="Menu Items" value={restMenu.length} subtitle={`${restMenu.filter((m) => m.isAvailable).length} available`} icon={<Utensils className="h-5 w-5" />} accent="navy" />
        <KPICard title="Low-Stock Alerts" value={alertInventoryItems.length} subtitle={`${lowStockItems.length} low • ${outOfStockItems.length} out`} icon={<AlertTriangle className="h-5 w-5" />} accent="gold" />
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {alertInventoryItems.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5 dark:border-rose-900/40 dark:bg-rose-950/20">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <h2 className="font-heading text-base font-bold text-rose-900 dark:text-rose-200">
                      Restock Alert: {alertInventoryItems.length} Ingredient(s) Below Threshold
                    </h2>
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      {alertInventoryItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInventoryFilter('alerts');
                    setActiveTab('inventory');
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  View Low-Stock Items
                </button>
              </div>
            </div>
          )}
          {incomingOrders.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-amber-900 dark:text-amber-200">
                    {incomingOrders.length} Incoming Order(s) Awaiting Acceptance
                  </h2>
                  <p className="text-xs text-amber-800/80 dark:text-amber-300">Accepting automatically creates a Kanban ticket in the Kitchen Dashboard.</p>
                </div>
                <button type="button" onClick={() => setActiveTab('orders')} className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white">
                  Review Incoming
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 font-heading text-base font-bold">Weekly Revenue (INR)</h3>
              <RevenueAreaChart data={SALES_SERIES} />
            </div>
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 font-heading text-base font-bold">Weekly Order Volume</h3>
              <OrdersBarChart data={SALES_SERIES} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'incoming', 'active', 'completed', 'cancelled'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOrderFilter(f)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize ${
                  orderFilter === f ? 'bg-[#F97316] text-white' : 'bg-white text-slate-700 border border-orange-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <DataTable
            data={visibleOrders}
            columns={orderColumns}
            rowKey={(o) => o.id}
            searchPlaceholder="Search order number..."
            searchFilter={(o, q) => o.orderNumber.toLowerCase().includes(q)}
          />
        </div>
      )}

      {activeTab === 'menu' && (
        <div className="space-y-6">
          {/* Categories */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Food Categories</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {restCategories.map((cat) => (
                <span key={cat.id} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {cat.name}
                  <button type="button" onClick={() => deleteCategory(cat.id)} className="text-rose-500 hover:text-rose-700" aria-label={`Delete ${cat.name}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-4 flex max-w-md gap-2">
              <input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCatName.trim()) return;
                  addCategory({ restaurantId: restId, name: newCatName.trim(), displayOrder: restCategories.length + 1, isActive: true });
                  setNewCatName('');
                  toast.success('Category added!');
                }}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white"
              >
                Add Category
              </button>
            </div>
          </div>

          {/* Menu Items */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-heading text-lg font-bold">Menu Items ({restMenu.length})</h2>
              <div className="inline-flex rounded-xl border border-orange-100 bg-white p-1 text-xs font-bold dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setMenuFilter('all')}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    menuFilter === 'all' ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  All ({restMenu.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMenuFilter('featured')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    menuFilter === 'featured' ? 'bg-[#FACC15] text-slate-900' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Star className="h-3 w-3 fill-current" /> Featured ({featuredMenuCount})
                </button>
                <button
                  type="button"
                  onClick={() => setMenuFilter('bestsellers')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    menuFilter === 'bestsellers' ? 'bg-[#16A34A] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Trophy className="h-3 w-3" /> Bestsellers ({bestsellerCount})
                </button>
              </div>
              <select
                value={salesWindow}
                onChange={(e) => setSalesWindow(e.target.value as typeof salesWindow)}
                aria-label="Sales timeframe filter"
                className="rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="all">All Time</option>
              </select>
              <select
                value={menuSalesSort}
                onChange={(e) => setMenuSalesSort(e.target.value as typeof menuSalesSort)}
                aria-label="Sort by sales"
                className="rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="default">Default Order</option>
                <option value="highest">Highest Sales</option>
                <option value="lowest">Lowest Sales</option>
              </select>
              <select
                value={dietaryFilter}
                onChange={(e) => setDietaryFilter(e.target.value as typeof dietaryFilter)}
                aria-label="Filter by dietary label"
                className="rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">All Dietary Labels</option>
                {DIETARY_LABELS.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={allergenFilter}
                onChange={(e) => setAllergenFilter(e.target.value as typeof allergenFilter)}
                aria-label="Filter by allergen information"
                className="rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">All Allergen Info</option>
                <option value="not_provided">Allergen Info Not Provided</option>
                <option value="declared_any">Has Declared Allergens</option>
                {ALLERGEN_OPTIONS.map((allergen) => (
                  <option key={allergen} value={allergen}>
                    Contains: {allergen}
                  </option>
                ))}
              </select>
              {restMenu.length > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={restMenu.length > 0 && restMenu.every((m) => selectedMenuIds.includes(m.id))}
                    onChange={(e) =>
                      setSelectedMenuIds(e.target.checked ? restMenu.map((m) => m.id) : [])
                    }
                    className="accent-[#F97316]"
                  />
                  Select All
                </label>
              )}
              {selectedMenuIds.length > 0 && (
                <span className="text-xs font-semibold text-[#F97316]">
                  {selectedMenuIds.length} selected
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedMenuIds.length === 0}
                onClick={() => setBulkPriceModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-[#F97316] transition hover:bg-[#F97316] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800"
              >
                <IndianRupee className="h-3.5 w-3.5" /> Bulk Update Prices
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setItemForm({
                    name: '',
                    description: '',
                    price: 299,
                    categoryId: restCategories[0]?.id ?? 'cat-1',
                    isVeg: true,
                    dietaryLabels: ['Vegetarian'],
                    allergenInfoStatus: 'not_provided',
                    allergens: [],
                    crossContaminationWarning: '',
                    isAvailable: true,
                    preparationTime: 15,
                    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&auto=format&fit=crop&q=80',
                    customizations: [],
                  });
                  setItemModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Add Dish
              </button>
            </div>
          </div>

          {visibleMenu.length === 0 || (menuFilter === 'bestsellers' && !hasSalesData) ? (
            <EmptyState
              title={
                menuFilter === 'bestsellers'
                  ? 'No bestseller sales data available'
                  : 'No featured dishes yet'
              }
              description={
                menuFilter === 'bestsellers'
                  ? 'Completed (delivered) orders in the selected timeframe are required to compute top-selling items.'
                  : 'Click the Star icon on any in-stock dish to mark it as Featured.'
              }
              action={
                <button
                  type="button"
                  onClick={() => {
                    setMenuFilter('all');
                    setSalesWindow('all');
                  }}
                  className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
                >
                  View All Dishes
                </button>
              }
            />
          ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleMenu.map((item) => {
              const schedule = item.availabilitySchedule;
              const isSelected = selectedMenuIds.includes(item.id);
              const isFeaturedActive = Boolean(item.isFeatured && item.isAvailable);
              const bestsellerRank = bestsellerRankMap[item.id];
              const unitsSold = unitsSoldMap[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border bg-white p-4 transition dark:bg-slate-900 ${
                    isSelected
                      ? 'border-[#F97316] ring-2 ring-orange-500/20'
                      : 'border-orange-100 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedMenuIds((prev) =>
                            prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                          )
                        }
                        aria-label={`Select ${item.name}`}
                        className="mt-1 h-4 w-4 cursor-pointer accent-[#F97316]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'}`} />
                          <h3 className="font-heading text-sm font-bold">{item.name}</h3>
                          {bestsellerRank && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300">
                              <Trophy className="h-3 w-3" /> Bestseller #{bestsellerRank}
                            </span>
                          )}
                          {isFeaturedActive && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                              <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" /> Featured #{item.featuredPriority ?? 1}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatCurrency(item.price)} • {item.preparationTime} mins prep •{' '}
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{unitsSold} sold</span>
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {getItemDietaryLabels(item).map((label) => (
                            <span
                              key={label}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${DIETARY_BADGE_STYLES[label]}`}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                        {(() => {
                          const allergenInfo = getItemAllergenInfo(item);
                          if (allergenInfo.status === 'not_provided') {
                            return (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  Allergen Info Not Provided
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div className="mt-1.5 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {allergenInfo.allergens.map((allergen) => (
                                  <span
                                    key={allergen}
                                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                                  >
                                    <AlertTriangle className="h-2.5 w-2.5" /> Allergen: {allergen}
                                  </span>
                                ))}
                                {allergenInfo.allergens.length === 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                                    <AlertTriangle className="h-2.5 w-2.5" /> See Allergen Note (Not Certified Free)
                                  </span>
                                )}
                              </div>
                              {allergenInfo.crossContaminationWarning && (
                                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  Cross-contamination note: {allergenInfo.crossContaminationWarning}
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleFoodFeatured(item.id);
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.message);
                        }}
                        aria-label={isFeaturedActive ? `Unfeature ${item.name}` : `Mark ${item.name} as Featured`}
                        title={isFeaturedActive ? 'Unfeature Dish' : 'Mark as Featured'}
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                          isFeaturedActive
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'border border-slate-200 text-slate-500 hover:border-amber-300 hover:text-amber-700 dark:border-slate-700'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isFeaturedActive ? 'fill-[#FACC15] text-[#FACC15]' : ''}`} />
                        {isFeaturedActive ? 'Featured' : 'Feature'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleFoodAvailability(item.id);
                          toast.info(`${item.name} marked ${item.isAvailable ? 'unavailable' : 'available'}`);
                        }}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                          item.isAvailable ? 'bg-emerald-50 text-[#16A34A]' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.isAvailable ? 'In Stock' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateMenuItem(item)}
                        aria-label={`Duplicate ${item.name}`}
                        title="Duplicate Dish"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const allergenInfo = getItemAllergenInfo(item);
                          setEditingItem(item);
                          setItemForm({
                            name: item.name,
                            description: item.description,
                            price: item.price,
                            categoryId: item.categoryId,
                            isVeg: item.isVeg,
                            dietaryLabels: getItemDietaryLabels(item),
                            allergenInfoStatus: allergenInfo.status,
                            allergens: allergenInfo.allergens,
                            crossContaminationWarning: allergenInfo.crossContaminationWarning,
                            isAvailable: item.isAvailable,
                            preparationTime: item.preparationTime,
                            image: item.image,
                            customizations: item.customizations ?? [],
                          });
                          setItemModalOpen(true);
                        }}
                        aria-label="Edit item"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteFoodItem(item.id);
                          toast.success(`Removed ${item.name}`);
                        }}
                        aria-label="Delete item"
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Availability Schedule Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium ${
                        schedule
                          ? schedule.alwaysAvailable
                            ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15'
                            : 'bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                      {formatAvailabilitySchedule(schedule)}
                    </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {isFeaturedActive && (
                          <label className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-2 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                            <span>Priority:</span>
                            <input
                              type="number"
                              min={1}
                              max={99}
                              value={item.featuredPriority ?? 1}
                              onChange={(e) => {
                                const res = updateFoodFeaturedPriority(item.id, Number(e.target.value));
                                if (res.ok) toast.success(res.message);
                                else toast.error(res.message);
                              }}
                              aria-label={`Featured priority for ${item.name}`}
                              className="w-12 rounded border border-amber-200 bg-white px-1.5 py-0.5 text-center font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => setAddonsItemId(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 transition hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:text-slate-200"
                        >
                          <Layers className="h-3.5 w-3.5" />
                          Manage Addons ({(item.customizations ?? []).reduce((s, g) => s + g.options.length, 0)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduleItemId(item.id)}
                          className="rounded-lg border border-orange-200 px-2.5 py-1 font-semibold text-[#F97316] transition hover:bg-orange-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          {schedule ? 'Edit Schedule' : 'Schedule'}
                        </button>
                        {schedule && (
                          <button
                            type="button"
                            onClick={() => {
                              updateFoodAvailabilitySchedule(item.id, undefined);
                              toast.info(`Removed availability schedule for ${item.name}`);
                            }}
                            className="rounded-lg border border-rose-200 px-2 py-1 font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/40 dark:hover:bg-rose-950/30"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}

          <ComboMealsSection restaurantId={restId} menuItems={restMenu} />
          <SpecialMenusSection restaurantId={restId} menuItems={restMenu} />
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="space-y-5">
          {alertInventoryItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Restock Alert:</strong> {lowStockItems.length} low-stock and {outOfStockItems.length} out-of-stock item(s):{' '}
                  {alertInventoryItems.map((i) => i.name).join(', ')}.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInventoryFilter(inventoryFilter === 'alerts' ? 'all' : 'alerts')}
                className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
              >
                {inventoryFilter === 'alerts' ? 'Show All' : 'Filter Alerts'}
              </button>
            </div>
          )}

          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Ingredient name"
              value={newInv.name}
              onChange={(e) => setNewInv({ ...newInv, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Category"
              value={newInv.category}
              onChange={(e) => setNewInv({ ...newInv, category: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              min={0}
              placeholder="Qty"
              value={newInv.quantity}
              onChange={(e) => setNewInv({ ...newInv, quantity: Math.max(0, Number(e.target.value)) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              min={0}
              placeholder="Min Threshold"
              value={newInv.minThreshold}
              onChange={(e) => setNewInv({ ...newInv, minThreshold: Math.max(0, Number(e.target.value)) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Unit (kg/L/g)"
              value={newInv.unit}
              onChange={(e) => setNewInv({ ...newInv, unit: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newInv.name.trim()) return;
                addInventoryItem({ ...newInv, restaurantId: restId });
                setNewInv({ name: '', category: 'Spices', unit: 'kg', quantity: 10, minThreshold: 5 });
                toast.success('Ingredient added to inventory!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add Stock
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${restInventory.length})` },
              { id: 'alerts', label: `Low & Out (${alertInventoryItems.length})` },
              { id: 'low_stock', label: `Low Stock (${lowStockItems.length})` },
              { id: 'out_of_stock', label: `Out of Stock (${outOfStockItems.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setInventoryFilter(f.id as typeof inventoryFilter)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  inventoryFilter === f.id
                    ? 'bg-[#F97316] text-white'
                    : 'border border-orange-100 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {visibleInventory.length === 0 ? (
            <EmptyState
              title="No matching inventory items"
              description="All items in this filter look healthy."
              action={
                <button
                  type="button"
                  onClick={() => setInventoryFilter('all')}
                  className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
                >
                  Show All Inventory
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleInventory.map((inv) => {
                const cardStyle =
                  inv.status === 'out_of_stock'
                    ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
                    : inv.status === 'low_stock'
                    ? 'border-amber-300 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-500/10'
                    : 'border-orange-100 bg-white dark:border-slate-800 dark:bg-slate-900';
                return (
                  <div key={inv.id} className={`rounded-2xl border p-4 transition ${cardStyle}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-sm font-bold">{inv.name}</h3>
                        <p className="text-xs text-slate-500">{inv.category} • Min {inv.minThreshold} {inv.unit}</p>
                      </div>
                      <StatusBadge
                        status={inv.status}
                        label={
                          inv.status === 'in_stock'
                            ? 'In Stock'
                            : inv.status === 'low_stock'
                            ? 'Low Stock'
                            : 'Out of Stock'
                        }
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <span>Min Threshold:</span>
                        <input
                          type="number"
                          min={0}
                          value={inv.minThreshold}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            updateInventoryThreshold(inv.id, val);
                          }}
                          aria-label={`Minimum threshold for ${inv.name}`}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                        />
                        <span>{inv.unit}</span>
                      </label>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="font-heading text-lg font-bold">{inv.quantity} {inv.unit}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextQty = Math.max(0, inv.quantity - 2);
                            updateInventoryQuantity(inv.id, -2);
                            if (nextQty === 0) toast.error(`${inv.name} is now Out of Stock!`);
                            else if (nextQty <= inv.minThreshold) toast.warning(`Restock Alert: ${inv.name} fell below minimum threshold (${inv.minThreshold} ${inv.unit}).`);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                        >
                          -2
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateInventoryQuantity(inv.id, 5);
                            toast.success(`Restocked ${inv.name} (+5 ${inv.unit})`);
                          }}
                          className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-xs font-bold text-white"
                        >
                          +5 Restock
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Staff full name"
              value={newStaff.name}
              onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={newStaff.role}
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as typeof newStaff.role })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Head Chef</option>
              <option>Sous Chef</option>
              <option>Line Cook</option>
              <option>Prep Cook</option>
            </select>
            <select
              value={newStaff.shift}
              onChange={(e) => setNewStaff({ ...newStaff, shift: e.target.value as typeof newStaff.shift })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!newStaff.name.trim()) return;
                addKitchenStaff({ ...newStaff, restaurantId: restId, status: 'active' });
                setNewStaff({ name: '', role: 'Line Cook', shift: 'Morning', phone: '9845000111' });
                toast.success('Kitchen staff member added!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add Staff
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {restStaff.map((st) => (
              <div key={st.id} className="flex items-center justify-between rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h3 className="font-heading text-sm font-bold">{st.name}</h3>
                  <p className="text-xs text-slate-500">{st.role} • {st.shift} Shift • Avg {st.avgPrepTime}m prep</p>
                </div>
                <select
                  value={st.status}
                  onChange={(e) => updateKitchenStaffStatus(st.id, e.target.value as typeof st.status)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="active">Active</option>
                  <option value="on_break">On Break</option>
                  <option value="off_duty">Off Duty</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'hours' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold">Operating Hours</h2>
              {activeHoliday && (
                <StatusBadge status="cancelled" label="Temporarily Closed (Holiday)" />
              )}
            </div>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {myRestaurant.openingHours.map((h, idx) => (
                <div key={h.day} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span className="w-28 font-semibold">{h.day}</span>
                  <span className="text-slate-500">{h.isClosed ? 'Closed' : `${h.open} – ${h.close}`}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = myRestaurant.openingHours.map((day, i) =>
                        i === idx ? { ...day, isClosed: !day.isClosed } : day
                      );
                      updateRestaurantProfile(restId, { openingHours: updated });
                      toast.info(`Updated ${h.day} schedule`);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                  >
                    {h.isClosed ? 'Mark Open' : 'Mark Closed'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <HolidayManagementSection
            restaurant={myRestaurant}
            onSaveHolidays={(holidays) => updateRestaurantProfile(restId, { holidays })}
          />
        </div>
      )}

      {activeTab === 'offers' && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="CODE (e.g. SPICE15)"
              value={newOffer.code}
              onChange={(e) => setNewOffer({ ...newOffer, code: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Offer title"
              value={newOffer.name}
              onChange={(e) => setNewOffer({ ...newOffer, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              placeholder="% Off"
              value={newOffer.value}
              onChange={(e) => setNewOffer({ ...newOffer, value: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newOffer.code || !newOffer.name) return;
                addCoupon({
                  code: newOffer.code,
                  name: newOffer.name,
                  description: `${newOffer.value}% off on orders above ₹${newOffer.minimumOrder}`,
                  type: 'percentage',
                  value: newOffer.value,
                  minimumOrder: newOffer.minimumOrder,
                  maximumDiscount: 150,
                  usageLimit: 500,
                  userLimit: 3,
                  validFrom: new Date().toISOString(),
                  validUntil: '2027-01-31T23:59:59.000Z',
                  applicableRestaurants: [restId],
                  isActive: true,
                });
                setNewOffer({ code: '', name: '', value: 15, minimumOrder: 299 });
                toast.success('Restaurant offer published!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              Create Offer
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {coupons.map((c) => (
              <div key={c.id} className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#F97316]">{c.code}</span>
                  <StatusBadge status={c.isActive ? 'active' : 'paused'} />
                </div>
                <p className="mt-2 font-semibold text-sm">{c.name}</p>
                <p className="mt-1 text-xs text-slate-500">{c.description}</p>
              </div>
            ))}
          </div>

          <HappyHourDiscountsSection
            restaurantId={restId}
            menuItems={restMenu}
            categories={restCategories}
          />
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {restReviews.length === 0 ? (
            <EmptyState title="No customer reviews yet" description="Reviews for your orders will appear here." />
          ) : (
            restReviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-heading text-sm font-bold">{rev.userName}</p>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">★ {rev.rating}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                {rev.reply ? (
                  <div className="mt-3 rounded-xl bg-orange-50/70 p-3 text-xs dark:bg-slate-800">
                    <p className="font-bold text-[#F97316]">Your Reply:</p>
                    <p>{rev.reply.comment}</p>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <input
                      value={replyMap[rev.id] ?? ''}
                      onChange={(e) => setReplyMap({ ...replyMap, [rev.id]: e.target.value })}
                      placeholder="Write a polite reply..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const text = replyMap[rev.id]?.trim();
                        if (!text) return;
                        replyToReview(rev.id, user?.id ?? 'user-restaurant-1', myRestaurant.name, text);
                        toast.success('Reply posted!');
                      }}
                      className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold">7-Day Sales Performance</h2>
              <button
                type="button"
                onClick={() => {
                  exportToCSV('sales-analytics.csv', SALES_SERIES);
                  toast.success('Exported sales analytics CSV!');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download CSV
              </button>
            </div>
            <RevenueAreaChart data={SALES_SERIES} height={300} />
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-xl rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Restaurant Profile & Settings</h2>
          <div className="mt-4 space-y-4">
            <input
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              value={profileForm.description}
              onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">Avg Prep + Delivery (min)</label>
                <input
                  type="number"
                  value={profileForm.deliveryTime}
                  onChange={(e) => setProfileForm({ ...profileForm, deliveryTime: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">Minimum Order (₹)</label>
                <input
                  type="number"
                  value={profileForm.minimumOrder}
                  onChange={(e) => setProfileForm({ ...profileForm, minimumOrder: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={profileForm.isOpen}
                onChange={(e) => setProfileForm({ ...profileForm, isOpen: e.target.checked })}
                className="accent-[#16A34A]"
              />
              Accepting Orders Online
            </label>
            <button
              type="button"
              onClick={() => {
                updateRestaurantProfile(restId, profileForm);
                toast.success('Restaurant settings saved!');
              }}
              className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
            >
              Save Restaurant Profile
            </button>
          </div>
        </div>
      )}

      <Modal open={itemModalOpen} onClose={() => setItemModalOpen(false)} title={editingItem ? 'Edit Dish' : 'Add New Menu Item'}>
        <div className="space-y-3">
          <input
            placeholder="Dish Name"
            value={itemForm.name}
            onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={itemForm.description}
            onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={itemForm.categoryId}
              onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
              aria-label="Food category"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {restCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Image URL"
              value={itemForm.image}
              onChange={(e) => setItemForm({ ...itemForm, image: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={1}
              placeholder="Price (INR)"
              value={itemForm.price}
              onChange={(e) => setItemForm({ ...itemForm, price: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              min={1}
              placeholder="Prep mins"
              value={itemForm.preparationTime}
              onChange={(e) => setItemForm({ ...itemForm, preparationTime: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={itemForm.isVeg}
                onChange={(e) => {
                  const veg = e.target.checked;
                  const filtered = itemForm.dietaryLabels.filter(
                    (l) => l !== 'Vegetarian' && l !== 'Non-Vegetarian'
                  );
                  const nextLabels: DietaryLabel[] = [veg ? 'Vegetarian' : 'Non-Vegetarian', ...filtered];
                  const err = validateDietaryLabels(nextLabels);
                  if (err) {
                    toast.error(err);
                    return;
                  }
                  setItemForm({ ...itemForm, isVeg: veg, dietaryLabels: nextLabels });
                }}
                className="accent-[#16A34A]"
              />
              Pure Vegetarian Dish
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={itemForm.isAvailable}
                onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })}
                className="accent-[#F97316]"
              />
              Available Now
            </label>
          </div>
          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Declared Dietary Labels
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DIETARY_LABELS.map((label) => {
                const active = itemForm.dietaryLabels.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleFormDietaryLabel(label)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                      active
                        ? `${DIETARY_BADGE_STYLES[label]} ring-2 ring-[#F97316]/40`
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Restaurant-declared dietary info only — not a verified allergen safety guarantee.
            </p>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Allergen Declaration
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setItemForm({
                      ...itemForm,
                      allergenInfoStatus: 'not_provided',
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    itemForm.allergenInfoStatus === 'not_provided'
                      ? 'bg-[#0F172A] text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  Info Not Provided
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setItemForm({
                      ...itemForm,
                      allergenInfoStatus: 'declared',
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    itemForm.allergenInfoStatus === 'declared'
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  Declare Allergens
                </button>
              </div>
            </div>
            {itemForm.allergenInfoStatus === 'declared' ? (
              <>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALLERGEN_OPTIONS.map((allergen) => {
                    const selected = itemForm.allergens.includes(allergen);
                    return (
                      <button
                        key={allergen}
                        type="button"
                        onClick={() => {
                          const exists = itemForm.allergens.includes(allergen);
                          const nextAllergens = exists
                            ? itemForm.allergens.filter((a) => a !== allergen)
                            : [...itemForm.allergens, allergen];
                          setItemForm({ ...itemForm, allergens: nextAllergens });
                        }}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                          selected
                            ? 'bg-rose-600 text-white ring-2 ring-rose-300'
                            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {allergen}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={itemForm.crossContaminationWarning}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, crossContaminationWarning: e.target.value })
                  }
                  placeholder="Optional cross-contamination warning (e.g. Prepared in shared nut kitchen)"
                  className="mt-2.5 w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </>
            ) : (
              <p className="mt-2 text-[11px] text-slate-500">
                Marked as &ldquo;Allergen Info Not Provided&rdquo;. Empty selections are never treated as allergen-free.
              </p>
            )}
          </div>
          {itemForm.customizations.length > 0 && (
            <p className="rounded-xl bg-orange-50/70 px-3 py-2 text-xs font-medium text-[#F97316] dark:bg-orange-500/10">
              Includes {itemForm.customizations.length} copied variant/addon group(s) (
              {itemForm.customizations.reduce((s, g) => s + g.options.length, 0)} options).
            </p>
          )}
          <button
            type="button"
            onClick={handleSaveMenuItem}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            {editingItem ? 'Save Changes' : 'Add Dish to Menu'}
          </button>
        </div>
      </Modal>

      <MenuScheduleModal
        item={restMenu.find((m) => m.id === scheduleItemId) ?? null}
        open={Boolean(scheduleItemId)}
        onClose={() => setScheduleItemId(null)}
        onSave={(itemId, schedule) => {
          updateFoodAvailabilitySchedule(itemId, schedule);
          toast.success('Availability schedule saved!');
        }}
        onRemove={(itemId) => {
          updateFoodAvailabilitySchedule(itemId, undefined);
          toast.info('Availability schedule removed.');
        }}
      />

      <BulkPriceUpdateModal
        items={restMenu.filter((m) => selectedMenuIds.includes(m.id))}
        open={bulkPriceModalOpen}
        onClose={() => setBulkPriceModalOpen(false)}
        onConfirm={(updates) => {
          bulkUpdateFoodPrices(updates);
          setSelectedMenuIds([]);
          toast.success(`Updated prices for ${updates.length} menu item(s)!`);
        }}
      />

      <ManageAddonsModal
        item={restMenu.find((m) => m.id === addonsItemId) ?? null}
        open={Boolean(addonsItemId)}
        onClose={() => setAddonsItemId(null)}
        onSave={(itemId, customizations) => {
          updateFoodCustomizations(itemId, customizations);
          toast.success('Food addons & customizations saved!');
        }}
      />
    </DashboardLayout>
  );
}
