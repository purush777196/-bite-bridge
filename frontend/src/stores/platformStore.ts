import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Address,
  AuditLog,
  AvailabilitySchedule,
  Campaign,
  CartItem,
  ComboMeal,
  Coupon,
  Delivery,
  DeliveryIssue,
  DeliveryPartner,
  RiderAvailabilityEvent,
  DeliveryStatus,
  DeliveryZone,
  FAQItem,
  FoodCategory,
  FoodCustomization,
  FoodItem,
  HappyHourDiscount,
  InventoryItem,
  Invoice,
  KitchenOrder,
  KitchenOrderStatus,
  KitchenShift,
  KitchenStaffMember,
  LoyaltyReward,
  Notification,
  Order,
  OrderStatus,
  PaymentMethod,
  Payout,
  PlatformSettings,
  PromotionalBanner,
  ReferralProgram,
  Refund,
  RefundStatus,
  Restaurant,
  Review,
  SelectedCustomization,
  Settlement,
  SpecialMenu,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  Transaction,
  User,
  UserRole,
} from '@/types';
import {
  DEMO_USERS,
  MOCK_ADDRESSES,
  MOCK_AUDIT_LOGS,
  MOCK_BANNERS,
  MOCK_CAMPAIGNS,
  MOCK_CATEGORIES,
  MOCK_COUPONS,
  MOCK_DELIVERIES,
  MOCK_DELIVERY_PARTNERS,
  MOCK_DELIVERY_ZONES,
  MOCK_FAQS,
  MOCK_FOOD_ITEMS,
  MOCK_INVENTORY,
  MOCK_INVOICES,
  MOCK_KITCHEN_ORDERS,
  MOCK_KITCHEN_STAFF,
  MOCK_LOYALTY_REWARDS,
  MOCK_NOTIFICATIONS,
  MOCK_ORDERS,
  MOCK_PAYOUTS,
  MOCK_PLATFORM_SETTINGS,
  MOCK_REFERRALS,
  MOCK_REFUNDS,
  MOCK_RESTAURANTS,
  MOCK_REVIEWS,
  MOCK_SETTLEMENTS,
  MOCK_SUPPORT_TICKETS,
  MOCK_TRANSACTIONS,
} from '@/mocks';
import { STORAGE_KEYS } from '@/constants';
import { generateId, generateOrderNumber, generateTicketNumber } from '@/utils';
import { validateHappyHourDiscount } from '@/utils/happyHourDiscounts';
import {
  validateRestaurantCouponInput,
  type RestaurantCouponInput,
} from '@/utils/restaurantCoupons';
import {
  evaluateMinimumOrderRequirement,
  validateMinimumOrderConfig,
  type MinimumOrderConfigInput,
} from '@/utils/minimumOrder';
import {
  evaluateDailyOrderCapacity,
  validateDailyCapacityConfig,
  type DailyCapacityConfigInput,
} from '@/utils/dailyOrderCapacity';
import {
  buildOrderPauseRecord,
  evaluateOrderPauseStatus,
  validatePauseInput,
  type OrderPauseInput,
} from '@/utils/orderPause';

export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['picked_up', 'cancelled'],
  picked_up: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export interface ActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}

interface PlatformState {
  users: User[];
  addresses: Address[];
  restaurants: Restaurant[];
  categories: FoodCategory[];
  foodItems: FoodItem[];
  comboMeals: ComboMeal[];
  specialMenus: SpecialMenu[];
  happyHourDiscounts: HappyHourDiscount[];
  orders: Order[];
  kitchenOrders: KitchenOrder[];
  deliveries: Delivery[];
  deliveryPartners: DeliveryPartner[];
  riderAvailabilityHistory: RiderAvailabilityEvent[];
  deliveryZones: DeliveryZone[];
  inventory: InventoryItem[];
  kitchenStaff: KitchenStaffMember[];
  kitchenShifts: KitchenShift[];
  coupons: Coupon[];
  campaigns: Campaign[];
  banners: PromotionalBanner[];
  referrals: ReferralProgram[];
  loyaltyRewards: LoyaltyReward[];
  loyaltyPoints: number;
  reviews: Review[];
  supportTickets: SupportTicket[];
  faqs: FAQItem[];
  notifications: Notification[];
  transactions: Transaction[];
  settlements: Settlement[];
  payouts: Payout[];
  refunds: Refund[];
  invoices: Invoice[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
  favoriteRestaurantIds: string[];
  favoriteFoodIds: string[];
  cart: CartItem[];
  appliedCouponCode: string | null;

  // Cart & Customer Checkout
  addToCart: (foodItem: FoodItem, quantity?: number, customizations?: SelectedCustomization[], specialInstructions?: string) => ActionResult;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string | null) => ActionResult<{ discount: number }>;
  placeOrder: (params: {
    customerId: string;
    address: Address;
    paymentMethod: PaymentMethod;
    specialInstructions?: string;
  }) => ActionResult<Order>;
  reorderFromOrder: (orderId: string) => ActionResult;
  toggleFavoriteRestaurant: (restaurantId: string) => void;
  toggleFavoriteFood: (foodItemId: string) => void;
  addAddress: (address: Omit<Address, 'id'>) => Address;
  deleteAddress: (addressId: string) => void;
  setDefaultAddress: (userId: string, addressId: string) => void;
  redeemLoyaltyReward: (rewardId: string) => ActionResult;
  submitReview: (params: {
    userId: string;
    userName: string;
    restaurantId: string;
    orderId: string;
    rating: number;
    comment: string;
  }) => void;

  // Restaurant & Kitchen Workflow
  restaurantAcceptOrder: (orderId: string, actorId: string) => ActionResult;
  restaurantRejectOrder: (orderId: string, actorId: string, reason?: string) => ActionResult;
  kitchenUpdateOrderStatus: (kitchenOrderId: string, nextStatus: KitchenOrderStatus, actorId: string) => ActionResult;
  updateKitchenOrderPrepTime: (kitchenOrderId: string, minutes: number) => ActionResult;
  updateKitchenOrderPriority: (kitchenOrderId: string, priority: KitchenOrder['priority']) => ActionResult;
  updateFoodPreparationTime: (foodItemId: string, minutes: number) => ActionResult;
  addFoodItem: (item: Omit<FoodItem, 'id' | 'rating' | 'reviewCount' | 'orderCount' | 'createdAt' | 'updatedAt'>) => FoodItem;
  updateFoodItem: (id: string, patch: Partial<FoodItem>) => void;
  deleteFoodItem: (id: string) => void;
  toggleFoodAvailability: (id: string) => void;
  toggleFoodFeatured: (id: string) => ActionResult;
  updateFoodFeaturedPriority: (id: string, priority: number) => ActionResult;
  updateFoodAvailabilitySchedule: (id: string, schedule: AvailabilitySchedule | undefined) => void;
  bulkUpdateFoodPrices: (updates: { id: string; price: number }[]) => void;
  updateFoodCustomizations: (id: string, customizations: FoodCustomization[]) => void;
  addComboMeal: (combo: Omit<ComboMeal, 'id' | 'createdAt' | 'updatedAt'>) => ActionResult<ComboMeal>;
  updateComboMeal: (id: string, patch: Partial<Omit<ComboMeal, 'id' | 'restaurantId' | 'createdAt' | 'updatedAt'>>) => ActionResult;
  deleteComboMeal: (id: string) => void;
  toggleComboMealStatus: (id: string) => ActionResult;
  addSpecialMenu: (menu: Omit<SpecialMenu, 'id' | 'createdAt' | 'updatedAt'>) => ActionResult<SpecialMenu>;
  updateSpecialMenu: (id: string, patch: Partial<Omit<SpecialMenu, 'id' | 'restaurantId' | 'createdAt' | 'updatedAt'>>) => ActionResult;
  deleteSpecialMenu: (id: string) => void;
  toggleSpecialMenuEnabled: (id: string) => ActionResult;
  addHappyHourDiscount: (
    discount: Omit<HappyHourDiscount, 'id' | 'createdAt' | 'updatedAt'>
  ) => ActionResult<HappyHourDiscount>;
  updateHappyHourDiscount: (
    id: string,
    patch: Partial<Omit<HappyHourDiscount, 'id' | 'restaurantId' | 'createdAt' | 'updatedAt'>>
  ) => ActionResult;
  deleteHappyHourDiscount: (id: string) => void;
  toggleHappyHourDiscountEnabled: (id: string) => ActionResult;
  addCategory: (cat: Omit<FoodCategory, 'id'>) => void;
  deleteCategory: (id: string) => void;
  updateInventoryQuantity: (id: string, delta: number) => void;
  updateInventoryThreshold: (id: string, minThreshold: number) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'lastRestocked' | 'status'>) => void;
  addKitchenStaff: (staff: Omit<KitchenStaffMember, 'id' | 'ordersPrepared' | 'avgPrepTime'>) => void;
  updateKitchenStaffStatus: (id: string, status: KitchenStaffMember['status']) => void;
  addKitchenShift: (shift: Omit<KitchenShift, 'id'>) => ActionResult<KitchenShift>;
  updateKitchenShift: (id: string, shift: Omit<KitchenShift, 'id'>) => ActionResult;
  deleteKitchenShift: (id: string) => void;
  updateRestaurantProfile: (restaurantId: string, patch: Partial<Restaurant>) => void;
  updateRestaurantMinimumOrder: (
    restaurantId: string,
    config: MinimumOrderConfigInput
  ) => ActionResult;
  updateRestaurantDailyCapacity: (
    restaurantId: string,
    config: DailyCapacityConfigInput
  ) => ActionResult;
  pauseRestaurantOrders: (restaurantId: string, input: OrderPauseInput) => ActionResult;
  resumeRestaurantOrders: (restaurantId: string) => ActionResult;
  replyToReview: (reviewId: string, userId: string, userName: string, comment: string) => void;

  // Delivery Partner & Delivery Manager Workflow
  togglePartnerOnline: (partnerId: string) => void;
  assignDeliveryPartner: (deliveryId: string, partnerId: string, actorId: string) => ActionResult;
  deliveryPartnerAccept: (deliveryId: string, partnerId: string) => ActionResult;
  deliveryPartnerReject: (deliveryId: string, partnerId: string) => ActionResult;
  deliveryPartnerUpdateStatus: (deliveryId: string, status: DeliveryStatus, actorId: string, otpInput?: string) => ActionResult;
  reportDeliveryIssue: (deliveryId: string, issue: Omit<DeliveryIssue, 'id' | 'reportedAt' | 'resolved'>) => void;
  resolveDeliveryIssue: (deliveryId: string) => void;
  addDeliveryZone: (zone: Omit<DeliveryZone, 'id'>) => void;
  updateDeliveryZone: (id: string, patch: Partial<DeliveryZone>) => void;

  // Admin, Finance, Support & Marketing
  toggleUserActive: (userId: string, actorId: string) => ActionResult;
  verifyRestaurant: (restaurantId: string, verified: boolean, actorId: string) => void;
  updateRestaurantCommission: (restaurantId: string, commissionRate: number, actorId: string) => void;
  verifyDeliveryPartner: (partnerId: string, verified: boolean, actorId: string) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>, actorId: string) => void;
  processSettlement: (settlementId: string, actorId: string) => void;
  processPayout: (payoutId: string, actorId: string) => void;
  updateRefundStatus: (refundId: string, status: RefundStatus, actorId: string, rejectionReason?: string) => void;
  addTicket: (ticket: { customerId: string; customerName: string; customerEmail: string; type: SupportTicket['type']; priority: TicketPriority; subject: string; description: string; relatedOrderId?: string }) => SupportTicket;
  updateTicketStatus: (ticketId: string, status: TicketStatus, resolution?: string) => void;
  escalateTicket: (ticketId: string, reason: string) => ActionResult;
  assignTicket: (ticketId: string, staffName: string) => void;
  addTicketMessage: (ticketId: string, message: { userId: string; userName: string; userRole: UserRole; message: string; isInternal?: boolean }) => void;
  addFAQ: (faq: Omit<FAQItem, 'id' | 'updatedAt'>) => void;
  toggleFAQPublished: (id: string) => void;
  addCampaign: (campaign: Omit<Campaign, 'id' | 'metrics' | 'createdAt' | 'updatedAt' | 'spent'>) => void;
  updateCampaignStatus: (id: string, status: Campaign['status']) => void;
  addCoupon: (coupon: Omit<Coupon, 'id' | 'usedCount' | 'createdAt'>) => void;
  toggleCouponActive: (id: string) => void;
  createRestaurantCoupon: (restaurantId: string, input: RestaurantCouponInput) => ActionResult<Coupon>;
  updateRestaurantCoupon: (id: string, restaurantId: string, input: RestaurantCouponInput) => ActionResult;
  toggleRestaurantCouponActive: (id: string, restaurantId: string) => ActionResult;
  addBanner: (banner: Omit<PromotionalBanner, 'id'>) => void;
  toggleBannerActive: (id: string) => void;
  broadcastPromoNotification: (title: string, message: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  resetDemoState: () => void;
}

const initialData = () => ({
  users: DEMO_USERS,
  addresses: MOCK_ADDRESSES,
  restaurants: MOCK_RESTAURANTS,
  categories: MOCK_CATEGORIES,
  foodItems: MOCK_FOOD_ITEMS,
  comboMeals: [
    {
      id: 'combo-1',
      restaurantId: 'rest-1',
      name: 'Royal Mughlai Feast Combo',
      description: 'Hyderabadi Chicken Dum Biryani paired with Old Delhi Butter Chicken for a celebratory feast.',
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80',
      items: [
        { foodItemId: 'food-1', quantity: 1 },
        { foodItemId: 'food-2', quantity: 1 },
      ],
      sellingPrice: 599,
      status: 'active',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
  ] as ComboMeal[],
  specialMenus: [
    {
      id: 'smenu-1',
      restaurantId: 'rest-1',
      name: 'Morning Breakfast Express',
      menuType: 'Breakfast',
      description: 'Quick morning favourites and fresh chai combos.',
      foodItemIds: ['food-1', 'food-2'],
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      startTime: '07:00',
      endTime: '11:30',
      isEnabled: true,
      createdAt: '2026-12-01T07:00:00.000Z',
      updatedAt: '2026-12-10T07:00:00.000Z',
    },
    {
      id: 'smenu-2',
      restaurantId: 'rest-1',
      name: 'Late Night Midnight Cravings',
      menuType: 'Dinner',
      description: 'Overnight curated dinner & supper menu.',
      foodItemIds: ['food-1', 'food-2'],
      days: ['Fri', 'Sat', 'Sun'],
      startTime: '22:00',
      endTime: '02:00',
      isEnabled: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
  ] as SpecialMenu[],
  happyHourDiscounts: [
    {
      id: 'hh-1',
      restaurantId: 'rest-1',
      name: 'Afternoon Chai & Biryani Happy Hour',
      description: '20% off signature dishes during mid-afternoon hours.',
      targetType: 'items',
      targetIds: ['food-1', 'food-2'],
      discountType: 'percentage',
      discountValue: 20,
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '15:00',
      endTime: '18:00',
      isEnabled: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
  ] as HappyHourDiscount[],
  orders: MOCK_ORDERS,
  kitchenOrders: MOCK_KITCHEN_ORDERS,
  deliveries: MOCK_DELIVERIES,
  deliveryPartners: MOCK_DELIVERY_PARTNERS,
  deliveryZones: MOCK_DELIVERY_ZONES,
  inventory: MOCK_INVENTORY,
  kitchenStaff: MOCK_KITCHEN_STAFF,
  kitchenShifts: [
    {
      id: 'shift-1',
      staffId: 'ks-1',
      staffName: 'Chef Arjun Kapoor',
      shiftDate: new Date().toISOString().slice(0, 10),
      shiftType: 'Morning',
      startTime: '07:00',
      endTime: '15:00',
    },
    {
      id: 'shift-2',
      staffId: 'ks-2',
      staffName: 'Ramesh Nair',
      shiftDate: new Date().toISOString().slice(0, 10),
      shiftType: 'Afternoon',
      startTime: '14:00',
      endTime: '22:00',
    },
    {
      id: 'shift-3',
      staffId: 'ks-3',
      staffName: 'Deepak Verma',
      shiftDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      shiftType: 'Night',
      startTime: '22:00',
      endTime: '06:00',
    },
  ] as KitchenShift[],
  coupons: MOCK_COUPONS,
  campaigns: MOCK_CAMPAIGNS,
  banners: MOCK_BANNERS,
  referrals: MOCK_REFERRALS,
  loyaltyRewards: MOCK_LOYALTY_REWARDS,
  loyaltyPoints: 620,
  reviews: MOCK_REVIEWS,
  supportTickets: MOCK_SUPPORT_TICKETS,
  faqs: MOCK_FAQS,
  notifications: MOCK_NOTIFICATIONS,
  transactions: MOCK_TRANSACTIONS,
  settlements: MOCK_SETTLEMENTS,
  payouts: MOCK_PAYOUTS,
  refunds: MOCK_REFUNDS,
  invoices: MOCK_INVOICES,
  auditLogs: MOCK_AUDIT_LOGS,
  settings: MOCK_PLATFORM_SETTINGS,
  favoriteRestaurantIds: ['rest-1', 'rest-3'],
  favoriteFoodIds: ['food-1', 'food-5', 'food-7'],
  cart: [] as CartItem[],
  appliedCouponCode: null as string | null,
});

function toShiftIntervalMs(dateStr: string, startTime: string, endTime: string, shiftType: KitchenShift['shiftType']): [number, number] | null {
  const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!dateStr || !timeRe.test(startTime) || !timeRe.test(endTime)) return null;
  const start = new Date(`${dateStr}T${startTime}:00`).getTime();
  let end = new Date(`${dateStr}T${endTime}:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  if (shiftType === 'Night' && endTime <= startTime) {
    end += 24 * 60 * 60 * 1000;
  }
  return [start, end];
}

function validateShiftTimingAndOverlap(
  candidate: Omit<KitchenShift, 'id'>,
  existing: KitchenShift[],
  ignoreId?: string
): string | null {
  if (!candidate.staffId || !candidate.staffName.trim()) return 'Select a kitchen staff member.';
  if (!candidate.shiftDate) return 'Shift date is required.';
  const interval = toShiftIntervalMs(candidate.shiftDate, candidate.startTime, candidate.endTime, candidate.shiftType);
  if (!interval) return 'Enter valid shift start and end times.';
  const [startMs, endMs] = interval;
  if (endMs <= startMs) {
    return candidate.shiftType === 'Night'
      ? 'Shift duration must be greater than 0 minutes.'
      : 'End time must be later than start time.';
  }
  if (endMs - startMs > 16 * 60 * 60 * 1000) {
    return 'Shift length cannot exceed 16 hours.';
  }

  const conflict = existing.find((s) => {
    if (s.id === ignoreId || s.staffId !== candidate.staffId) return false;
    const other = toShiftIntervalMs(s.shiftDate, s.startTime, s.endTime, s.shiftType);
    if (!other) return false;
    return startMs < other[1] && endMs > other[0];
  });
  if (conflict) {
    return `${candidate.staffName} already has an overlapping ${conflict.shiftType} shift on ${conflict.shiftDate} (${conflict.startTime}–${conflict.endTime}).`;
  }
  return null;
}

function createAudit(actorId: string, users: User[], action: string, targetType: string, targetId: string, details: string): AuditLog {
  const actor = users.find((u) => u.id === actorId);
  return {
    id: generateId('aud-'),
    actorId,
    actorName: actor?.name ?? 'System Operator',
    actorRole: actor?.role ?? 'admin',
    action,
    targetType,
    targetId,
    details,
    timestamp: new Date().toISOString(),
    ipAddress: '103.21.45.10',
  };
}

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      addToCart: (foodItem, quantity = 1, customizations = [], specialInstructions) => {
        const currentCart = get().cart;
        if (currentCart.length > 0 && currentCart[0].foodItem.restaurantId !== foodItem.restaurantId) {
          // Replace cart when switching restaurants for clear single-kitchen checkout
          const newItem: CartItem = {
            id: generateId('cart-'),
            foodItem,
            quantity,
            customizations,
            specialInstructions,
          };
          set({ cart: [newItem], appliedCouponCode: null });
          return {
            ok: true,
            message: `Cart switched to ${foodItem.name} from new restaurant.`,
          };
        }

        const existingIndex = currentCart.findIndex(
          (c) =>
            c.foodItem.id === foodItem.id &&
            JSON.stringify(c.customizations) === JSON.stringify(customizations)
        );
        if (existingIndex >= 0) {
          const updated = [...currentCart];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
            specialInstructions: specialInstructions ?? updated[existingIndex].specialInstructions,
          };
          set({ cart: updated });
        } else {
          set({
            cart: [
              ...currentCart,
              { id: generateId('cart-'), foodItem, quantity, customizations, specialInstructions },
            ],
          });
        }
        return { ok: true, message: `${foodItem.name} added to cart.` };
      },

      updateCartQuantity: (cartItemId, quantity) => {
        if (quantity <= 0) {
          set({ cart: get().cart.filter((c) => c.id !== cartItemId) });
          return;
        }
        set({
          cart: get().cart.map((c) => (c.id === cartItemId ? { ...c, quantity } : c)),
        });
      },

      removeFromCart: (cartItemId) => {
        set({ cart: get().cart.filter((c) => c.id !== cartItemId) });
      },

      clearCart: () => set({ cart: [], appliedCouponCode: null }),

      applyCoupon: (code) => {
        if (!code) {
          set({ appliedCouponCode: null });
          return { ok: true, message: 'Coupon removed.', data: { discount: 0 } };
        }
        const normalized = code.trim().toUpperCase();
        const coupon = get().coupons.find((c) => c.code.toUpperCase() === normalized && c.isActive);
        if (!coupon) {
          return { ok: false, message: 'Invalid or expired coupon code.' };
        }
        const subtotal = get().cart.reduce((sum, item) => sum + item.foodItem.price * item.quantity, 0);
        if (subtotal < coupon.minimumOrder) {
          return {
            ok: false,
            message: `Minimum order of ₹${coupon.minimumOrder} required for ${coupon.code}.`,
          };
        }
        let discount = 0;
        if (coupon.type === 'fixed') discount = coupon.value;
        else if (coupon.type === 'percentage') {
          discount = Math.round((subtotal * coupon.value) / 100);
          if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
        } else if (coupon.type === 'free_delivery') {
          discount = 35;
        }
        set({ appliedCouponCode: coupon.code });
        return { ok: true, message: `Coupon ${coupon.code} applied! Saved ₹${discount}.`, data: { discount } };
      },

      placeOrder: ({ customerId, address, paymentMethod, specialInstructions }) => {
        const { cart, restaurants, coupons, appliedCouponCode, settings } = get();
        if (cart.length === 0) {
          return { ok: false, message: 'Your cart is empty.' };
        }
        const restaurantId = cart[0].foodItem.restaurantId;
        const restaurant = restaurants.find((r) => r.id === restaurantId);
        const subtotal = cart.reduce((sum, item) => {
          const addonTotal = (item.foodItem.customizations ?? []).reduce((aSum, cust) => {
            const sel = item.customizations.find((s) => s.customizationId === cust.id);
            if (!sel) return aSum;
            return (
              aSum +
              cust.options
                .filter((o) => sel.optionIds.includes(o.id))
                .reduce((oSum, o) => oSum + o.price, 0)
            );
          }, 0);
          return sum + (item.foodItem.price + addonTotal) * item.quantity;
        }, 0);

        if (restaurant) {
          const minCheck = evaluateMinimumOrderRequirement({
            restaurant,
            foodSubtotalBeforeExtras: subtotal,
            orderType: 'delivery',
          });
          if (!minCheck.met && minCheck.message) {
            return { ok: false, message: minCheck.message };
          }
        }

        const coupon = appliedCouponCode
          ? coupons.find((c) => c.code === appliedCouponCode && c.isActive)
          : undefined;
        let discount = 0;
        let deliveryFee = subtotal >= settings.freeDeliveryThreshold ? 0 : (restaurant?.deliveryFee ?? settings.baseDeliveryFee);
        if (coupon && subtotal >= coupon.minimumOrder) {
          if (coupon.type === 'fixed') discount = coupon.value;
          else if (coupon.type === 'percentage') {
            discount = Math.round((subtotal * coupon.value) / 100);
            if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
          } else if (coupon.type === 'free_delivery') {
            deliveryFee = 0;
          }
        }
        const tax = Math.round(subtotal * (settings.gstRate / 100));
        const total = Math.max(0, subtotal + deliveryFee + tax - discount);
        const now = new Date().toISOString();
        const otp = String(Math.floor(1000 + Math.random() * 9000));
        const orderId = generateId('ord-');
        const orderNumber = generateOrderNumber();

        const newOrder: Order = {
          id: orderId,
          orderNumber,
          customerId,
          restaurantId,
          items: cart.map((c) => ({
            id: generateId('oi-'),
            foodItemId: c.foodItem.id,
            foodItem: c.foodItem,
            quantity: c.quantity,
            customizations: c.customizations,
            price: c.foodItem.price,
            specialInstructions: c.specialInstructions,
          })),
          status: 'pending',
          statusHistory: [
            { status: 'pending', timestamp: now, updatedBy: customerId, note: `Placed via ${paymentMethod.toUpperCase()}` },
          ],
          subtotal,
          deliveryFee,
          tax,
          discount,
          total,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
          paymentMethod,
          paymentId: `pay_${paymentMethod.toUpperCase()}_${Date.now().toString().slice(-6)}`,
          address,
          couponId: coupon?.id,
          couponDiscount: discount,
          specialInstructions,
          estimatedDeliveryTime: new Date(Date.now() + 32 * 60000).toISOString(),
          otp,
          createdAt: now,
          updatedAt: now,
        };

        const commissionRate = restaurant?.commissionRate ?? settings.defaultCommissionRate;
        const commissionAmount = Math.round((subtotal * commissionRate) / 100);

        const newTransaction: Transaction = {
          id: generateId('txn-'),
          orderId,
          orderNumber,
          type: 'order_payment',
          status: paymentMethod === 'cod' ? 'pending' : 'completed',
          amount: total,
          currency: 'INR',
          paymentMethod,
          paymentId: newOrder.paymentId,
          customerId,
          restaurantId,
          commissionAmount,
          settlementAmount: subtotal - commissionAmount,
          createdAt: now,
          updatedAt: now,
        };

        const newNotif: Notification = {
          id: generateId('notif-'),
          userId: restaurant?.ownerId ?? 'user-restaurant-1',
          type: 'order_placed',
          title: `New Order ${orderNumber}`,
          message: `Order worth ₹${total} received for ${restaurant?.name ?? 'Restaurant'}.`,
          isRead: false,
          actionUrl: '/restaurant',
          createdAt: now,
        };

        const customerNotif: Notification = {
          id: generateId('notif-'),
          userId: customerId,
          type: 'order_placed',
          title: `Order ${orderNumber} Placed!`,
          message: `Your delivery OTP is ${otp}. Waiting for restaurant confirmation.`,
          isRead: false,
          actionUrl: '/customer',
          createdAt: now,
        };

        set((state) => ({
          orders: [newOrder, ...state.orders],
          transactions: [newTransaction, ...state.transactions],
          notifications: [newNotif, customerNotif, ...state.notifications],
          cart: [],
          appliedCouponCode: null,
          loyaltyPoints: state.loyaltyPoints + Math.round(total / 20),
          coupons: coupon
            ? state.coupons.map((cp) => (cp.id === coupon.id ? { ...cp, usedCount: cp.usedCount + 1 } : cp))
            : state.coupons,
        }));

        return { ok: true, message: `Order ${orderNumber} placed successfully!`, data: newOrder };
      },

      reorderFromOrder: (orderId) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, message: 'Original order not found.' };
        const cartItems: CartItem[] = order.items.map((item) => ({
          id: generateId('cart-'),
          foodItem: item.foodItem,
          quantity: item.quantity,
          customizations: item.customizations,
          specialInstructions: item.specialInstructions,
        }));
        set({ cart: cartItems, appliedCouponCode: null });
        return { ok: true, message: `Loaded ${cartItems.length} item(s) from ${order.orderNumber} into cart.` };
      },

      toggleFavoriteRestaurant: (restaurantId) => {
        const exists = get().favoriteRestaurantIds.includes(restaurantId);
        set({
          favoriteRestaurantIds: exists
            ? get().favoriteRestaurantIds.filter((id) => id !== restaurantId)
            : [...get().favoriteRestaurantIds, restaurantId],
        });
      },

      toggleFavoriteFood: (foodItemId) => {
        const exists = get().favoriteFoodIds.includes(foodItemId);
        set({
          favoriteFoodIds: exists
            ? get().favoriteFoodIds.filter((id) => id !== foodItemId)
            : [...get().favoriteFoodIds, foodItemId],
        });
      },

      addAddress: (address) => {
        const newAddr: Address = { ...address, id: generateId('addr-') };
        set((state) => ({
          addresses: address.isDefault
            ? [...state.addresses.map((a) => (a.userId === address.userId ? { ...a, isDefault: false } : a)), newAddr]
            : [...state.addresses, newAddr],
        }));
        return newAddr;
      },

      deleteAddress: (addressId) => {
        set({ addresses: get().addresses.filter((a) => a.id !== addressId) });
      },

      setDefaultAddress: (userId, addressId) => {
        set({
          addresses: get().addresses.map((a) =>
            a.userId === userId ? { ...a, isDefault: a.id === addressId } : a
          ),
        });
      },

      redeemLoyaltyReward: (rewardId) => {
        const reward = get().loyaltyRewards.find((r) => r.id === rewardId);
        if (!reward) return { ok: false, message: 'Reward not found.' };
        if (get().loyaltyPoints < reward.pointsRequired) {
          return { ok: false, message: `Need ${reward.pointsRequired - get().loyaltyPoints} more points.` };
        }
        set((state) => ({
          loyaltyPoints: state.loyaltyPoints - reward.pointsRequired,
          loyaltyRewards: state.loyaltyRewards.map((r) => (r.id === rewardId ? { ...r, isRedeemed: true } : r)),
        }));
        return { ok: true, message: `Redeemed ${reward.title}!` };
      },

      submitReview: ({ userId, userName, restaurantId, orderId, rating, comment }) => {
        const now = new Date().toISOString();
        set((state) => {
          const existing = state.reviews.find((r) => r.orderId === orderId);
          const nextReviews = existing
            ? state.reviews.map((r) => (r.orderId === orderId ? { ...r, rating, comment, updatedAt: now } : r))
            : [
                {
                  id: generateId('rev-'),
                  userId,
                  userName,
                  restaurantId,
                  orderId,
                  rating,
                  comment,
                  createdAt: now,
                  updatedAt: now,
                },
                ...state.reviews,
              ];
          return {
            reviews: nextReviews,
            loyaltyPoints: existing ? state.loyaltyPoints : state.loyaltyPoints + 25,
            orders: state.orders.map((o) => (o.id === orderId ? { ...o, rating, review: comment } : o)),
          };
        });
      },

      restaurantAcceptOrder: (orderId, actorId) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, message: 'Order not found.' };
        if (!VALID_ORDER_TRANSITIONS[order.status].includes('confirmed')) {
          return { ok: false, message: `Cannot accept an order in "${order.status}" state.` };
        }
        const restaurant = get().restaurants.find((r) => r.id === order.restaurantId);
        if (restaurant) {
          const nowDate = new Date();
          const pauseStatus = evaluateOrderPauseStatus(restaurant, nowDate);
          if (pauseStatus.isPaused) {
            return {
              ok: false,
              message: `Order acceptance is temporarily paused (${pauseStatus.reason}). Resume orders to accept new requests.`,
            };
          }
          const cap = evaluateDailyOrderCapacity(restaurant, get().orders, nowDate);
          if (cap.capacityReached) {
            return {
              ok: false,
              message: `Daily order capacity reached (${cap.acceptedTodayCount}/${cap.maxDailyOrders}). Cannot accept more orders today.`,
            };
          }
        }
        const now = new Date().toISOString();
        const estMinutes = Math.min(
          180,
          Math.max(1, ...order.items.map((item) => item.foodItem.preparationTime || 15))
        );
        const existingKO = get().kitchenOrders.find((ko) => ko.orderId === orderId);
        const newKO: KitchenOrder | null = existingKO
          ? null
          : {
              id: generateId('ko-'),
              orderId: order.id,
              orderNumber: order.orderNumber,
              items: order.items.map((item) => ({
                id: generateId('koi-'),
                foodItemId: item.foodItemId,
                name: item.foodItem.name,
                quantity: item.quantity,
                customizations: item.customizations,
                specialInstructions: item.specialInstructions,
                status: 'pending',
              })),
              status: 'pending',
              priority: order.items.reduce((s, i) => s + i.quantity, 0) >= 3 ? 'high' : 'normal',
              specialInstructions: order.specialInstructions,
              estimatedPrepMinutes: estMinutes,
              estimatedReadyTime: new Date(Date.now() + estMinutes * 60000).toISOString(),
            };

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'confirmed',
                  updatedAt: now,
                  statusHistory: [
                    ...o.statusHistory,
                    { status: 'confirmed', timestamp: now, updatedBy: actorId, note: 'Accepted by Restaurant' },
                  ],
                }
              : o
          ),
          kitchenOrders: newKO ? [newKO, ...state.kitchenOrders] : state.kitchenOrders,
          notifications: [
            {
              id: generateId('notif-'),
              userId: order.customerId,
              type: 'order_confirmed',
              title: `Order ${order.orderNumber} Confirmed`,
              message: 'Your order has been sent to the kitchen for preparation.',
              isRead: false,
              actionUrl: '/customer',
              createdAt: now,
            },
            ...state.notifications,
          ],
        }));

        return { ok: true, message: `Order ${order.orderNumber} accepted and sent to Kitchen Board.` };
      },

      restaurantRejectOrder: (orderId, actorId, reason = 'Kitchen at capacity') => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, message: 'Order not found.' };
        if (!VALID_ORDER_TRANSITIONS[order.status].includes('cancelled')) {
          return { ok: false, message: `Cannot cancel order in "${order.status}" state.` };
        }
        const now = new Date().toISOString();
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'cancelled',
                  paymentStatus: o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus,
                  updatedAt: now,
                  statusHistory: [
                    ...o.statusHistory,
                    { status: 'cancelled', timestamp: now, updatedBy: actorId, note: reason },
                  ],
                }
              : o
          ),
        }));
        return { ok: true, message: `Order ${order.orderNumber} rejected.` };
      },

      kitchenUpdateOrderStatus: (kitchenOrderId, nextStatus, actorId) => {
        const ko = get().kitchenOrders.find((k) => k.id === kitchenOrderId);
        if (!ko) return { ok: false, message: 'Kitchen ticket not found.' };
        const order = get().orders.find((o) => o.id === ko.orderId);
        if (!order) return { ok: false, message: 'Linked order not found.' };

        const now = new Date().toISOString();
        let targetOrderStatus: OrderStatus = order.status;
        if (nextStatus === 'preparing') targetOrderStatus = 'preparing';
        if (nextStatus === 'ready') targetOrderStatus = 'ready';

        if (targetOrderStatus !== order.status && !VALID_ORDER_TRANSITIONS[order.status].includes(targetOrderStatus)) {
          // If order was still pending, auto-confirm before preparing
          if (order.status === 'pending' && nextStatus === 'preparing') {
            targetOrderStatus = 'preparing';
          } else {
            return { ok: false, message: `Invalid status transition from ${order.status} to ${targetOrderStatus}.` };
          }
        }

        const restaurant = get().restaurants.find((r) => r.id === order.restaurantId);
        let newDelivery: Delivery | null = null;
        if (nextStatus === 'ready' && !get().deliveries.some((d) => d.orderId === order.id)) {
          newDelivery = {
            id: generateId('del-'),
            orderId: order.id,
            orderNumber: order.orderNumber,
            status: 'assigned',
            restaurantAddress: restaurant?.address ?? MOCK_RESTAURANTS[0].address,
            customerAddress: order.address,
            restaurantCoordinates: restaurant?.address.coordinates,
            customerCoordinates: order.address.coordinates,
            distance: 3.1,
            estimatedDuration: 15,
            otp: order.otp ?? '4512',
            earnings: 60,
            createdAt: now,
            updatedAt: now,
          };
        }

        set((state) => ({
          kitchenOrders: state.kitchenOrders.map((k) =>
            k.id === kitchenOrderId
              ? {
                  ...k,
                  status: nextStatus,
                  startedAt: nextStatus === 'preparing' && !k.startedAt ? now : k.startedAt,
                  completedAt: nextStatus === 'ready' || nextStatus === 'completed' ? now : k.completedAt,
                  items: k.items.map((it) => ({
                    ...it,
                    status: nextStatus === 'preparing' ? 'preparing' : nextStatus === 'ready' || nextStatus === 'completed' ? 'ready' : it.status,
                  })),
                }
              : k
          ),
          orders:
            targetOrderStatus !== order.status
              ? state.orders.map((o) =>
                  o.id === order.id
                    ? {
                        ...o,
                        status: targetOrderStatus,
                        updatedAt: now,
                        statusHistory: [
                          ...o.statusHistory,
                          {
                            status: targetOrderStatus,
                            timestamp: now,
                            updatedBy: actorId,
                            note: nextStatus === 'preparing' ? 'Kitchen started preparing' : 'Ready for rider pickup',
                          },
                        ],
                      }
                    : o
                )
              : state.orders,
          deliveries: newDelivery ? [newDelivery, ...state.deliveries] : state.deliveries,
        }));

        return { ok: true, message: `Ticket ${ko.orderNumber} moved to ${nextStatus}.` };
      },

      updateKitchenOrderPrepTime: (kitchenOrderId, minutes) => {
        if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
          return { ok: false, message: 'Preparation time must be between 1 and 180 minutes.' };
        }
        const rounded = Math.round(minutes);
        const ko = get().kitchenOrders.find((k) => k.id === kitchenOrderId);
        if (!ko) return { ok: false, message: 'Kitchen ticket not found.' };
        const baseMs = ko.startedAt ? new Date(ko.startedAt).getTime() : Date.now();
        const estimatedReadyTime = new Date(baseMs + rounded * 60000).toISOString();

        set((state) => ({
          kitchenOrders: state.kitchenOrders.map((k) =>
            k.id === kitchenOrderId
              ? { ...k, estimatedPrepMinutes: rounded, estimatedReadyTime }
              : k
          ),
        }));
        return { ok: true, message: `Updated ${ko.orderNumber} prep time to ${rounded} mins.` };
      },

      updateKitchenOrderPriority: (kitchenOrderId, priority) => {
        const ko = get().kitchenOrders.find((k) => k.id === kitchenOrderId);
        if (!ko) return { ok: false, message: 'Kitchen ticket not found.' };
        const linkedOrder = get().orders.find((o) => o.id === ko.orderId);
        if (
          ko.status === 'completed' ||
          linkedOrder?.status === 'cancelled' ||
          linkedOrder?.status === 'refunded'
        ) {
          return {
            ok: false,
            message: 'Cannot change priority for completed or cancelled orders.',
          };
        }
        set((state) => ({
          kitchenOrders: state.kitchenOrders.map((k) =>
            k.id === kitchenOrderId ? { ...k, priority } : k
          ),
        }));
        return {
          ok: true,
          message: `Order ${ko.orderNumber} priority set to ${priority.toUpperCase()}.`,
        };
      },

      updateFoodPreparationTime: (foodItemId, minutes) => {
        if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
          return { ok: false, message: 'Preparation time must be between 1 and 180 minutes.' };
        }
        const rounded = Math.round(minutes);
        const item = get().foodItems.find((f) => f.id === foodItemId);
        if (!item) return { ok: false, message: 'Food item not found.' };
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            f.id === foodItemId ? { ...f, preparationTime: rounded, updatedAt: new Date().toISOString() } : f
          ),
        }));
        return { ok: true, message: `Updated ${item.name} prep time to ${rounded} mins.` };
      },

      addFoodItem: (item) => {
        const now = new Date().toISOString();
        const newItem: FoodItem = {
          ...item,
          id: generateId('food-'),
          rating: 4.6,
          reviewCount: 0,
          orderCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ foodItems: [newItem, ...state.foodItems] }));
        return newItem;
      },

      updateFoodItem: (id, patch) => {
        set((state) => {
          const nextFoodItems = state.foodItems.map((f) =>
            f.id === id
              ? {
                  ...f,
                  ...patch,
                  isFeatured: patch.isAvailable === false ? false : (patch.isFeatured ?? f.isFeatured),
                  updatedAt: new Date().toISOString(),
                }
              : f
          );
          const nowIso = new Date().toISOString();
          const nextCombos =
            patch.isAvailable === false
              ? state.comboMeals.map((c) =>
                  c.status === 'active' && c.items.some((ci) => ci.foodItemId === id)
                    ? { ...c, status: 'inactive' as const, updatedAt: nowIso }
                    : c
                )
              : state.comboMeals;
          return { foodItems: nextFoodItems, comboMeals: nextCombos };
        });
      },

      deleteFoodItem: (id) => {
        const nowIso = new Date().toISOString();
        set((state) => ({
          foodItems: state.foodItems.filter((f) => f.id !== id),
          comboMeals: state.comboMeals.map((c) =>
            c.items.some((ci) => ci.foodItemId === id)
              ? {
                  ...c,
                  items: c.items.filter((ci) => ci.foodItemId !== id),
                  status: 'inactive' as const,
                  updatedAt: nowIso,
                }
              : c
          ),
          specialMenus: state.specialMenus.map((m) =>
            m.foodItemIds.includes(id)
              ? {
                  ...m,
                  foodItemIds: m.foodItemIds.filter((fid) => fid !== id),
                  updatedAt: nowIso,
                }
              : m
          ),
        }));
      },

      toggleFoodAvailability: (id) => {
        const nowIso = new Date().toISOString();
        set((state) => {
          let becameUnavailable = false;
          const nextFoodItems = state.foodItems.map((f) => {
            if (f.id !== id) return f;
            const nextAvailable = !f.isAvailable;
            if (!nextAvailable) becameUnavailable = true;
            return {
              ...f,
              isAvailable: nextAvailable,
              isFeatured: nextAvailable ? f.isFeatured : false,
              updatedAt: nowIso,
            };
          });
          const nextCombos = becameUnavailable
            ? state.comboMeals.map((c) =>
                c.status === 'active' && c.items.some((ci) => ci.foodItemId === id)
                  ? { ...c, status: 'inactive' as const, updatedAt: nowIso }
                  : c
              )
            : state.comboMeals;
          return { foodItems: nextFoodItems, comboMeals: nextCombos };
        });
      },

      addComboMeal: (combo) => {
        const restaurantItems = get().foodItems.filter((f) => f.restaurantId === combo.restaurantId);
        if (!combo.name.trim()) {
          return { ok: false, message: 'Combo name is required.' };
        }
        if (combo.items.length < 2) {
          return { ok: false, message: 'Select at least 2 menu items for a combo meal.' };
        }
        let originalPrice = 0;
        for (const ci of combo.items) {
          const item = restaurantItems.find((f) => f.id === ci.foodItemId);
          if (!item) return { ok: false, message: 'One or more selected menu items were not found.' };
          if (!Number.isFinite(ci.quantity) || ci.quantity < 1) {
            return { ok: false, message: `Quantity for "${item.name}" must be at least 1.` };
          }
          if (combo.status === 'active' && !item.isAvailable) {
            return {
              ok: false,
              message: `Unavailable item "${item.name}" cannot be included in an active combo.`,
            };
          }
          originalPrice += item.price * Math.round(ci.quantity);
        }
        if (!Number.isFinite(combo.sellingPrice) || combo.sellingPrice <= 0) {
          return { ok: false, message: 'Combo selling price must be greater than ₹0.' };
        }
        if (combo.sellingPrice > originalPrice) {
          return {
            ok: false,
            message: `Selling price cannot exceed the combined price (₹${originalPrice}).`,
          };
        }
        const now = new Date().toISOString();
        const created: ComboMeal = {
          ...combo,
          name: combo.name.trim(),
          description: combo.description.trim() || 'Curated value combo meal.',
          items: combo.items.map((ci) => ({ ...ci, quantity: Math.round(ci.quantity) })),
          sellingPrice: Math.round(combo.sellingPrice),
          id: generateId('combo-'),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ comboMeals: [created, ...state.comboMeals] }));
        return { ok: true, message: `Created combo "${created.name}"!`, data: created };
      },

      updateComboMeal: (id, patch) => {
        const existing = get().comboMeals.find((c) => c.id === id);
        if (!existing) return { ok: false, message: 'Combo meal not found.' };
        const merged: ComboMeal = { ...existing, ...patch, updatedAt: new Date().toISOString() };
        const restaurantItems = get().foodItems.filter((f) => f.restaurantId === existing.restaurantId);
        if (!merged.name.trim()) {
          return { ok: false, message: 'Combo name is required.' };
        }
        if (merged.items.length < 2) {
          return { ok: false, message: 'Select at least 2 menu items for a combo meal.' };
        }
        let originalPrice = 0;
        for (const ci of merged.items) {
          const item = restaurantItems.find((f) => f.id === ci.foodItemId);
          if (!item) return { ok: false, message: 'One or more selected menu items were not found.' };
          if (!Number.isFinite(ci.quantity) || ci.quantity < 1) {
            return { ok: false, message: `Quantity for "${item.name}" must be at least 1.` };
          }
          if (merged.status === 'active' && !item.isAvailable) {
            return {
              ok: false,
              message: `Unavailable item "${item.name}" cannot be included in an active combo.`,
            };
          }
          originalPrice += item.price * Math.round(ci.quantity);
        }
        if (!Number.isFinite(merged.sellingPrice) || merged.sellingPrice <= 0) {
          return { ok: false, message: 'Combo selling price must be greater than ₹0.' };
        }
        if (merged.sellingPrice > originalPrice) {
          return {
            ok: false,
            message: `Selling price cannot exceed the combined price (₹${originalPrice}).`,
          };
        }
        set((state) => ({
          comboMeals: state.comboMeals.map((c) =>
            c.id === id
              ? {
                  ...merged,
                  name: merged.name.trim(),
                  description: merged.description.trim() || 'Curated value combo meal.',
                  items: merged.items.map((ci) => ({ ...ci, quantity: Math.round(ci.quantity) })),
                  sellingPrice: Math.round(merged.sellingPrice),
                }
              : c
          ),
        }));
        return { ok: true, message: `Updated combo "${merged.name.trim()}"!` };
      },

      deleteComboMeal: (id) => {
        set((state) => ({ comboMeals: state.comboMeals.filter((c) => c.id !== id) }));
      },

      toggleComboMealStatus: (id) => {
        const combo = get().comboMeals.find((c) => c.id === id);
        if (!combo) return { ok: false, message: 'Combo meal not found.' };
        const nextStatus = combo.status === 'active' ? 'inactive' : 'active';
        if (nextStatus === 'active') {
          if (combo.items.length < 2) {
            return { ok: false, message: 'Combo must include at least 2 menu items to activate.' };
          }
          for (const ci of combo.items) {
            const item = get().foodItems.find((f) => f.id === ci.foodItemId);
            if (!item || !item.isAvailable) {
              return {
                ok: false,
                message: `Cannot activate combo while "${item?.name ?? 'an included item'}" is unavailable.`,
              };
            }
          }
        }
        set((state) => ({
          comboMeals: state.comboMeals.map((c) =>
            c.id === id ? { ...c, status: nextStatus, updatedAt: new Date().toISOString() } : c
          ),
        }));
        return {
          ok: true,
          message: `Combo "${combo.name}" marked ${nextStatus}.`,
        };
      },

      addSpecialMenu: (menu) => {
        const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!menu.name.trim()) {
          return { ok: false, message: 'Special menu name is required.' };
        }
        if (menu.foodItemIds.length === 0) {
          return { ok: false, message: 'Select at least 1 menu item for the special menu.' };
        }
        if (menu.days.length === 0) {
          return { ok: false, message: 'Select at least 1 applicable weekday.' };
        }
        if (!timeRe.test(menu.startTime) || !timeRe.test(menu.endTime)) {
          return { ok: false, message: 'Enter valid start and end times (HH:mm).' };
        }
        if (menu.startTime === menu.endTime) {
          return { ok: false, message: 'Start time and end time cannot be identical.' };
        }
        const now = new Date().toISOString();
        const created: SpecialMenu = {
          ...menu,
          name: menu.name.trim(),
          description: menu.description?.trim() || undefined,
          id: generateId('smenu-'),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ specialMenus: [created, ...state.specialMenus] }));
        return { ok: true, message: `Created special menu "${created.name}"!`, data: created };
      },

      updateSpecialMenu: (id, patch) => {
        const existing = get().specialMenus.find((m) => m.id === id);
        if (!existing) return { ok: false, message: 'Special menu not found.' };
        const merged: SpecialMenu = { ...existing, ...patch, updatedAt: new Date().toISOString() };
        const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!merged.name.trim()) {
          return { ok: false, message: 'Special menu name is required.' };
        }
        if (merged.foodItemIds.length === 0) {
          return { ok: false, message: 'Select at least 1 menu item for the special menu.' };
        }
        if (merged.days.length === 0) {
          return { ok: false, message: 'Select at least 1 applicable weekday.' };
        }
        if (!timeRe.test(merged.startTime) || !timeRe.test(merged.endTime)) {
          return { ok: false, message: 'Enter valid start and end times (HH:mm).' };
        }
        if (merged.startTime === merged.endTime) {
          return { ok: false, message: 'Start time and end time cannot be identical.' };
        }
        set((state) => ({
          specialMenus: state.specialMenus.map((m) =>
            m.id === id
              ? {
                  ...merged,
                  name: merged.name.trim(),
                  description: merged.description?.trim() || undefined,
                }
              : m
          ),
        }));
        return { ok: true, message: `Updated special menu "${merged.name.trim()}"!` };
      },

      deleteSpecialMenu: (id) => {
        set((state) => ({ specialMenus: state.specialMenus.filter((m) => m.id !== id) }));
      },

      toggleSpecialMenuEnabled: (id) => {
        const existing = get().specialMenus.find((m) => m.id === id);
        if (!existing) return { ok: false, message: 'Special menu not found.' };
        const nextEnabled = !existing.isEnabled;
        set((state) => ({
          specialMenus: state.specialMenus.map((m) =>
            m.id === id ? { ...m, isEnabled: nextEnabled, updatedAt: new Date().toISOString() } : m
          ),
        }));
        return {
          ok: true,
          message: `Special menu "${existing.name}" ${nextEnabled ? 'enabled' : 'disabled'}.`,
        };
      },

      addHappyHourDiscount: (discount) => {
        const candidate = {
          ...discount,
          name: discount.name.trim(),
          description: discount.description?.trim() || undefined,
        };
        const err = validateHappyHourDiscount(
          candidate,
          get().happyHourDiscounts ?? [],
          get().foodItems
        );
        if (err) return { ok: false, message: err };
        const now = new Date().toISOString();
        const created: HappyHourDiscount = {
          ...candidate,
          id: generateId('hh-'),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          happyHourDiscounts: [created, ...(state.happyHourDiscounts ?? [])],
        }));
        return { ok: true, message: `Created Happy Hour discount "${created.name}"!`, data: created };
      },

      updateHappyHourDiscount: (id, patch) => {
        const current = get().happyHourDiscounts ?? [];
        const existing = current.find((d) => d.id === id);
        if (!existing) return { ok: false, message: 'Happy Hour discount not found.' };
        const merged = {
          ...existing,
          ...patch,
          name: (patch.name ?? existing.name).trim(),
          description: (patch.description ?? existing.description)?.trim() || undefined,
        };
        const err = validateHappyHourDiscount(merged, current, get().foodItems);
        if (err) return { ok: false, message: err };
        set((state) => ({
          happyHourDiscounts: (state.happyHourDiscounts ?? []).map((d) =>
            d.id === id ? { ...merged, updatedAt: new Date().toISOString() } : d
          ),
        }));
        return { ok: true, message: `Updated Happy Hour discount "${merged.name}"!` };
      },

      deleteHappyHourDiscount: (id) => {
        set((state) => ({
          happyHourDiscounts: (state.happyHourDiscounts ?? []).filter((d) => d.id !== id),
        }));
      },

      toggleHappyHourDiscountEnabled: (id) => {
        const current = get().happyHourDiscounts ?? [];
        const existing = current.find((d) => d.id === id);
        if (!existing) return { ok: false, message: 'Happy Hour discount not found.' };
        const nextEnabled = !existing.isEnabled;
        if (nextEnabled) {
          const err = validateHappyHourDiscount(
            { ...existing, isEnabled: true },
            current,
            get().foodItems
          );
          if (err) return { ok: false, message: err };
        }
        set((state) => ({
          happyHourDiscounts: (state.happyHourDiscounts ?? []).map((d) =>
            d.id === id ? { ...d, isEnabled: nextEnabled, updatedAt: new Date().toISOString() } : d
          ),
        }));
        return {
          ok: true,
          message: `Happy Hour discount "${existing.name}" ${nextEnabled ? 'enabled' : 'disabled'}.`,
        };
      },

      toggleFoodFeatured: (id) => {
        const item = get().foodItems.find((f) => f.id === id);
        if (!item) return { ok: false, message: 'Menu item not found.' };
        const nextFeatured = !item.isFeatured;
        if (nextFeatured && !item.isAvailable) {
          return {
            ok: false,
            message: `Cannot feature "${item.name}" while it is unavailable.`,
          };
        }
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            f.id === id
              ? {
                  ...f,
                  isFeatured: nextFeatured,
                  featuredPriority: nextFeatured ? f.featuredPriority ?? 1 : f.featuredPriority,
                  updatedAt: new Date().toISOString(),
                }
              : f
          ),
        }));
        return {
          ok: true,
          message: nextFeatured
            ? `${item.name} marked as Featured!`
            : `${item.name} removed from Featured items.`,
        };
      },

      updateFoodFeaturedPriority: (id, priority) => {
        if (!Number.isFinite(priority) || priority < 1 || priority > 99) {
          return { ok: false, message: 'Display priority must be between 1 and 99.' };
        }
        const rounded = Math.round(priority);
        const item = get().foodItems.find((f) => f.id === id);
        if (!item) return { ok: false, message: 'Menu item not found.' };
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            f.id === id
              ? { ...f, featuredPriority: rounded, updatedAt: new Date().toISOString() }
              : f
          ),
        }));
        return { ok: true, message: `Updated ${item.name} featured priority to #${rounded}.` };
      },

      updateFoodAvailabilitySchedule: (id, schedule) => {
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            f.id === id ? { ...f, availabilitySchedule: schedule, updatedAt: new Date().toISOString() } : f
          ),
        }));
      },

      bulkUpdateFoodPrices: (updates) => {
        const priceMap = new Map(
          updates
            .filter((u) => Number.isFinite(u.price) && u.price > 0)
            .map((u) => [u.id, Math.round(u.price * 100) / 100])
        );
        if (priceMap.size === 0) return;
        const now = new Date().toISOString();
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            priceMap.has(f.id) ? { ...f, price: priceMap.get(f.id)!, updatedAt: now } : f
          ),
        }));
      },

      updateFoodCustomizations: (id, customizations) => {
        set((state) => ({
          foodItems: state.foodItems.map((f) =>
            f.id === id ? { ...f, customizations, updatedAt: new Date().toISOString() } : f
          ),
        }));
      },

      addCategory: (cat) => {
        set((state) => ({ categories: [...state.categories, { ...cat, id: generateId('cat-') }] }));
      },

      deleteCategory: (id) => {
        const nowIso = new Date().toISOString();
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          happyHourDiscounts: (state.happyHourDiscounts ?? []).map((d) =>
            d.targetType === 'categories' && d.targetIds.includes(id)
              ? {
                  ...d,
                  targetIds: d.targetIds.filter((tid) => tid !== id),
                  isEnabled: d.targetIds.filter((tid) => tid !== id).length > 0 ? d.isEnabled : false,
                  updatedAt: nowIso,
                }
              : d
          ),
        }));
      },

      updateInventoryQuantity: (id, delta) => {
        set((state) => ({
          inventory: state.inventory.map((inv) => {
            if (inv.id !== id) return inv;
            const qty = Math.max(0, inv.quantity + delta);
            const status: InventoryItem['status'] =
              qty === 0 ? 'out_of_stock' : qty <= inv.minThreshold ? 'low_stock' : 'in_stock';
            return {
              ...inv,
              quantity: qty,
              status,
              lastRestocked: delta > 0 ? new Date().toISOString().slice(0, 10) : inv.lastRestocked,
            };
          }),
        }));
      },

      updateInventoryThreshold: (id, minThreshold) => {
        const safeThreshold = Math.max(0, Math.round(minThreshold));
        set((state) => ({
          inventory: state.inventory.map((inv) => {
            if (inv.id !== id) return inv;
            const status: InventoryItem['status'] =
              inv.quantity === 0 ? 'out_of_stock' : inv.quantity <= safeThreshold ? 'low_stock' : 'in_stock';
            return { ...inv, minThreshold: safeThreshold, status };
          }),
        }));
      },

      addInventoryItem: (item) => {
        const status: InventoryItem['status'] =
          item.quantity === 0 ? 'out_of_stock' : item.quantity <= item.minThreshold ? 'low_stock' : 'in_stock';
        set((state) => ({
          inventory: [
            { ...item, id: generateId('inv-'), status, lastRestocked: new Date().toISOString().slice(0, 10) },
            ...state.inventory,
          ],
        }));
      },

      addKitchenStaff: (staff) => {
        set((state) => ({
          kitchenStaff: [
            ...state.kitchenStaff,
            { ...staff, id: generateId('ks-'), ordersPrepared: 0, avgPrepTime: 16 },
          ],
        }));
      },

      updateKitchenStaffStatus: (id, status) => {
        set((state) => ({
          kitchenStaff: state.kitchenStaff.map((s) => (s.id === id ? { ...s, status } : s)),
        }));
      },

      addKitchenShift: (shift) => {
        const error = validateShiftTimingAndOverlap(shift, get().kitchenShifts ?? []);
        if (error) return { ok: false, message: error };
        const created: KitchenShift = { ...shift, id: generateId('shift-') };
        set((state) => ({ kitchenShifts: [...(state.kitchenShifts ?? []), created] }));
        return { ok: true, message: `Scheduled ${shift.shiftType} shift for ${shift.staffName}.`, data: created };
      },

      updateKitchenShift: (id, shift) => {
        const error = validateShiftTimingAndOverlap(shift, get().kitchenShifts ?? [], id);
        if (error) return { ok: false, message: error };
        set((state) => ({
          kitchenShifts: (state.kitchenShifts ?? []).map((s) => (s.id === id ? { ...shift, id } : s)),
        }));
        return { ok: true, message: `Updated ${shift.shiftType} shift for ${shift.staffName}.` };
      },

      deleteKitchenShift: (id) => {
        set((state) => ({
          kitchenShifts: (state.kitchenShifts ?? []).filter((s) => s.id !== id),
        }));
      },

      updateRestaurantProfile: (restaurantId, patch) => {
        set((state) => ({
          restaurants: state.restaurants.map((r) =>
            r.id === restaurantId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
          ),
        }));
      },

      updateRestaurantMinimumOrder: (restaurantId, config) => {
        const err = validateMinimumOrderConfig(config);
        if (err) return { ok: false, message: err };
        const exists = get().restaurants.some((r) => r.id === restaurantId);
        if (!exists) return { ok: false, message: 'Restaurant not found.' };
        set((state) => ({
          restaurants: state.restaurants.map((r) =>
            r.id === restaurantId
              ? {
                  ...r,
                  minimumOrderEnabled: config.minimumOrderEnabled,
                  minimumOrder: Math.round(config.minimumOrder),
                  pickupMinimumOrder: Math.round(config.pickupMinimumOrder),
                  updatedAt: new Date().toISOString(),
                }
              : r
          ),
        }));
        return { ok: true, message: 'Minimum order value settings saved!' };
      },

      updateRestaurantDailyCapacity: (restaurantId, config) => {
        const err = validateDailyCapacityConfig(config);
        if (err) return { ok: false, message: err };
        const exists = get().restaurants.some((r) => r.id === restaurantId);
        if (!exists) return { ok: false, message: 'Restaurant not found.' };
        set((state) => ({
          restaurants: state.restaurants.map((r) =>
            r.id === restaurantId
              ? {
                  ...r,
                  dailyOrderLimitEnabled: config.dailyOrderLimitEnabled,
                  maxDailyOrders: Math.round(config.maxDailyOrders),
                  updatedAt: new Date().toISOString(),
                }
              : r
          ),
        }));
        return { ok: true, message: 'Daily order capacity settings saved!' };
      },

      pauseRestaurantOrders: (restaurantId, input) => {
        const err = validatePauseInput(input);
        if (err) return { ok: false, message: err };
        const exists = get().restaurants.some((r) => r.id === restaurantId);
        if (!exists) return { ok: false, message: 'Restaurant not found.' };
        const now = new Date();
        const orderPause = buildOrderPauseRecord(input, now);
        set((state) => ({
          restaurants: state.restaurants.map((r) =>
            r.id === restaurantId
              ? { ...r, orderPause, updatedAt: now.toISOString() }
              : r
          ),
        }));
        return {
          ok: true,
          message:
            input.durationMinutes !== null
              ? `New orders paused for ${input.durationMinutes} mins (${input.reason}).`
              : `New orders paused until manually resumed (${input.reason}).`,
        };
      },

      resumeRestaurantOrders: (restaurantId) => {
        const exists = get().restaurants.some((r) => r.id === restaurantId);
        if (!exists) return { ok: false, message: 'Restaurant not found.' };
        set((state) => ({
          restaurants: state.restaurants.map((r) =>
            r.id === restaurantId
              ? { ...r, orderPause: undefined, updatedAt: new Date().toISOString() }
              : r
          ),
        }));
        return { ok: true, message: 'Order acceptance resumed!' };
      },

      replyToReview: (reviewId, userId, userName, comment) => {
        const now = new Date().toISOString();
        set((state) => ({
          reviews: state.reviews.map((rev) =>
            rev.id === reviewId
              ? { ...rev, reply: { id: generateId('rep-'), userId, userName, comment, createdAt: now }, updatedAt: now }
              : rev
          ),
        }));
      },

      togglePartnerOnline: (partnerId) => {
        const partner = get().deliveryPartners.find((p) => p.id === partnerId);
        if (!partner) return;
        const nextOnline = !partner.isOnline;
        const now = new Date().toISOString();
        set((state) => ({
          deliveryPartners: state.deliveryPartners.map((p) =>
            p.id === partnerId ? { ...p, isOnline: nextOnline } : p
          ),
          riderAvailabilityHistory: [
            {
              id: `avail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              partnerId,
              isOnline: nextOnline,
              changedAt: now,
            },
            ...state.riderAvailabilityHistory,
          ],
        }));
      },

      assignDeliveryPartner: (deliveryId, partnerId, actorId) => {
        const delivery = get().deliveries.find((d) => d.id === deliveryId);
        const partner = get().deliveryPartners.find((p) => p.id === partnerId);
        if (!delivery || !partner) return { ok: false, message: 'Delivery or partner not found.' };
        const partnerUser = get().users.find((u) => u.id === partner.userId);
        const now = new Date().toISOString();

        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId ? { ...d, deliveryPartnerId: partnerId, status: 'assigned', updatedAt: now } : d
          ),
          orders: state.orders.map((o) =>
            o.id === delivery.orderId ? { ...o, deliveryPartnerId: partnerId, updatedAt: now } : o
          ),
          auditLogs: [
            createAudit(
              actorId,
              state.users,
              'ASSIGNED_DELIVERY_PARTNER',
              'Delivery',
              deliveryId,
              `Assigned ${partnerUser?.name ?? partnerId} to ${delivery.orderNumber}`
            ),
            ...state.auditLogs,
          ],
          notifications: [
            {
              id: generateId('notif-'),
              userId: partner.userId,
              type: 'delivery_assigned',
              title: `New Delivery ${delivery.orderNumber}`,
              message: `Pickup from ${delivery.restaurantAddress.street}. Est. earnings ₹${delivery.earnings}.`,
              isRead: false,
              actionUrl: '/delivery-partner',
              createdAt: now,
            },
            ...state.notifications,
          ],
        }));

        return { ok: true, message: `Assigned ${partnerUser?.name ?? 'partner'} to ${delivery.orderNumber}.` };
      },

      deliveryPartnerAccept: (deliveryId, partnerId) => {
        const delivery = get().deliveries.find((d) => d.id === deliveryId);
        if (!delivery) return { ok: false, message: 'Delivery request not found.' };
        const now = new Date().toISOString();
        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId ? { ...d, deliveryPartnerId: partnerId, status: 'accepted', updatedAt: now } : d
          ),
          orders: state.orders.map((o) =>
            o.id === delivery.orderId ? { ...o, deliveryPartnerId: partnerId, updatedAt: now } : o
          ),
        }));
        return { ok: true, message: `Delivery ${delivery.orderNumber} accepted!` };
      },

      deliveryPartnerReject: (deliveryId) => {
        const delivery = get().deliveries.find((d) => d.id === deliveryId);
        if (!delivery) return { ok: false, message: 'Delivery not found.' };
        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId ? { ...d, deliveryPartnerId: undefined, status: 'assigned', updatedAt: new Date().toISOString() } : d
          ),
        }));
        return { ok: true, message: `Delivery ${delivery.orderNumber} returned to dispatch queue.` };
      },

      deliveryPartnerUpdateStatus: (deliveryId, nextStatus, actorId, otpInput) => {
        const delivery = get().deliveries.find((d) => d.id === deliveryId);
        if (!delivery) return { ok: false, message: 'Delivery not found.' };
        const order = get().orders.find((o) => o.id === delivery.orderId);
        if (!order) return { ok: false, message: 'Linked order not found.' };

        if (nextStatus === 'delivered') {
          const expectedOtp = delivery.otp ?? order.otp ?? '4829';
          if (otpInput?.trim() !== expectedOtp) {
            return { ok: false, message: `Invalid OTP. Ask customer for 4-digit OTP (hint: ${expectedOtp}).` };
          }
        }

        const now = new Date().toISOString();
        let nextOrderStatus: OrderStatus = order.status;
        if (nextStatus === 'picked_up') nextOrderStatus = 'picked_up';
        if (nextStatus === 'out_for_delivery') nextOrderStatus = 'out_for_delivery';
        if (nextStatus === 'delivered') nextOrderStatus = 'delivered';

        if (nextOrderStatus !== order.status && !VALID_ORDER_TRANSITIONS[order.status].includes(nextOrderStatus)) {
          return { ok: false, message: `Cannot transition order from ${order.status} to ${nextOrderStatus}.` };
        }

        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId
              ? {
                  ...d,
                  status: nextStatus,
                  pickedUpAt: nextStatus === 'picked_up' ? now : d.pickedUpAt,
                  deliveredAt: nextStatus === 'delivered' ? now : d.deliveredAt,
                  actualDuration: nextStatus === 'delivered' ? d.estimatedDuration ?? 16 : d.actualDuration,
                  updatedAt: now,
                }
              : d
          ),
          orders:
            nextOrderStatus !== order.status
              ? state.orders.map((o) =>
                  o.id === order.id
                    ? {
                        ...o,
                        status: nextOrderStatus,
                        paymentStatus: nextStatus === 'delivered' ? 'paid' : o.paymentStatus,
                        actualDeliveryTime: nextStatus === 'delivered' ? now : o.actualDeliveryTime,
                        updatedAt: now,
                        statusHistory: [
                          ...o.statusHistory,
                          {
                            status: nextOrderStatus,
                            timestamp: now,
                            updatedBy: actorId,
                            note:
                              nextStatus === 'picked_up'
                                ? 'Picked up from restaurant'
                                : nextStatus === 'out_for_delivery'
                                ? 'Rider en route to customer'
                                : 'Delivered & OTP verified',
                          },
                        ],
                      }
                    : o
                )
              : state.orders,
          deliveryPartners:
            nextStatus === 'delivered' && delivery.deliveryPartnerId
              ? state.deliveryPartners.map((p) =>
                  p.id === delivery.deliveryPartnerId
                    ? {
                        ...p,
                        totalDeliveries: p.totalDeliveries + 1,
                        completedDeliveries: p.completedDeliveries + 1,
                        earnings: p.earnings + delivery.earnings + (delivery.tip ?? 0),
                      }
                    : p
                )
              : state.deliveryPartners,
          transactions:
            nextStatus === 'delivered'
              ? state.transactions.map((t) =>
                  t.orderId === order.id
                    ? { ...t, status: 'completed', deliveryPartnerId: delivery.deliveryPartnerId, updatedAt: now }
                    : t
                )
              : state.transactions,
          notifications:
            nextStatus === 'delivered' || nextStatus === 'out_for_delivery'
              ? [
                  {
                    id: generateId('notif-'),
                    userId: order.customerId,
                    type: nextStatus === 'delivered' ? 'order_delivered' : 'order_out_for_delivery',
                    title: nextStatus === 'delivered' ? `Order ${order.orderNumber} Delivered!` : `Order ${order.orderNumber} Out for Delivery`,
                    message:
                      nextStatus === 'delivered'
                        ? 'Enjoy your meal! Please leave a quick rating.'
                        : `Rider is heading to you. Delivery OTP: ${order.otp ?? delivery.otp}`,
                    isRead: false,
                    actionUrl: '/customer',
                    createdAt: now,
                  },
                  ...state.notifications,
                ]
              : state.notifications,
        }));

        return { ok: true, message: `Delivery ${delivery.orderNumber} updated to ${nextStatus.replaceAll('_', ' ')}.` };
      },

      reportDeliveryIssue: (deliveryId, issue) => {
        const now = new Date().toISOString();
        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId
              ? {
                  ...d,
                  issueReported: { ...issue, id: generateId('iss-'), reportedAt: now, resolved: false },
                  updatedAt: now,
                }
              : d
          ),
        }));
      },

      resolveDeliveryIssue: (deliveryId) => {
        const now = new Date().toISOString();
        set((state) => ({
          deliveries: state.deliveries.map((d) =>
            d.id === deliveryId && d.issueReported
              ? { ...d, issueReported: { ...d.issueReported, resolved: true, resolvedAt: now }, updatedAt: now }
              : d
          ),
        }));
      },

      addDeliveryZone: (zone) => {
        set((state) => ({ deliveryZones: [...state.deliveryZones, { ...zone, id: generateId('zone-') }] }));
      },

      updateDeliveryZone: (id, patch) => {
        set((state) => ({
          deliveryZones: state.deliveryZones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
        }));
      },

      toggleUserActive: (userId, actorId) => {
        const target = get().users.find((u) => u.id === userId);
        if (!target) return { ok: false, message: 'User account not found.' };
        if (userId === actorId && target.isActive) {
          return { ok: false, message: 'You cannot suspend your own administrator account.' };
        }
        const nextActive = !target.isActive;
        const nextStatus: User['accountStatus'] = nextActive ? 'active' : 'suspended';
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId ? { ...u, isActive: nextActive, accountStatus: nextStatus } : u
          ),
          auditLogs: [
            createAudit(
              actorId,
              state.users,
              nextActive ? 'ACTIVATED_USER' : 'SUSPENDED_USER',
              'User',
              userId,
              `${nextActive ? 'Reactivated' : 'Suspended'} demo account ${target.email}`
            ),
            ...state.auditLogs,
          ],
        }));
        return {
          ok: true,
          message: `${target.name} has been ${nextActive ? 'reactivated' : 'suspended'}.`,
        };
      },

      verifyRestaurant: (restaurantId, verified, actorId) => {
        set((state) => ({
          restaurants: state.restaurants.map((r) => (r.id === restaurantId ? { ...r, isVerified: verified } : r)),
          auditLogs: [
            createAudit(
              actorId,
              state.users,
              verified ? 'APPROVED_RESTAURANT' : 'REVOKED_RESTAURANT',
              'Restaurant',
              restaurantId,
              `${verified ? 'Verified' : 'Revoked verification for'} restaurant ${restaurantId}`
            ),
            ...state.auditLogs,
          ],
        }));
      },

      updateRestaurantCommission: (restaurantId, commissionRate, actorId) => {
        set((state) => ({
          restaurants: state.restaurants.map((r) => (r.id === restaurantId ? { ...r, commissionRate } : r)),
          auditLogs: [
            createAudit(
              actorId,
              state.users,
              'UPDATED_COMMISSION_RATE',
              'Restaurant',
              restaurantId,
              `Updated commission rate to ${commissionRate}%`
            ),
            ...state.auditLogs,
          ],
        }));
      },

      verifyDeliveryPartner: (partnerId, verified, actorId) => {
        set((state) => ({
          deliveryPartners: state.deliveryPartners.map((p) =>
            p.id === partnerId
              ? { ...p, isVerified: verified, documents: p.documents.map((d) => ({ ...d, verified })) }
              : p
          ),
          auditLogs: [
            createAudit(
              actorId,
              state.users,
              verified ? 'VERIFIED_PARTNER' : 'UNVERIFIED_PARTNER',
              'DeliveryPartner',
              partnerId,
              `Partner KYC verification set to ${verified}`
            ),
            ...state.auditLogs,
          ],
        }));
      },

      updatePlatformSettings: (patch, actorId) => {
        set((state) => ({
          settings: { ...state.settings, ...patch },
          auditLogs: [
            createAudit(actorId, state.users, 'UPDATED_SETTINGS', 'PlatformSettings', 'global', 'Updated platform configuration'),
            ...state.auditLogs,
          ],
        }));
      },

      processSettlement: (settlementId, actorId) => {
        const now = new Date().toISOString();
        set((state) => ({
          settlements: state.settlements.map((s) =>
            s.id === settlementId ? { ...s, status: 'completed', paidAt: now } : s
          ),
          auditLogs: [
            createAudit(actorId, state.users, 'SETTLEMENT_DISBURSED', 'Settlement', settlementId, `Disbursed settlement ${settlementId}`),
            ...state.auditLogs,
          ],
        }));
      },

      processPayout: (payoutId, actorId) => {
        const now = new Date().toISOString();
        set((state) => ({
          payouts: state.payouts.map((p) =>
            p.id === payoutId ? { ...p, status: 'completed', paidAt: now } : p
          ),
          auditLogs: [
            createAudit(actorId, state.users, 'PAYOUT_DISBURSED', 'Payout', payoutId, `Disbursed rider payout ${payoutId}`),
            ...state.auditLogs,
          ],
        }));
      },

      updateRefundStatus: (refundId, status, actorId, rejectionReason) => {
        const now = new Date().toISOString();
        set((state) => ({
          refunds: state.refunds.map((r) =>
            r.id === refundId
              ? { ...r, status, processedAt: now, approvedBy: actorId, rejectionReason }
              : r
          ),
          auditLogs: [
            createAudit(actorId, state.users, 'REFUND_UPDATED', 'Refund', refundId, `Refund marked as ${status}`),
            ...state.auditLogs,
          ],
        }));
      },

      addTicket: (ticket) => {
        const now = new Date().toISOString();
        const newTicket: SupportTicket = {
          id: generateId('tkt-'),
          ticketNumber: generateTicketNumber(),
          ...ticket,
          status: 'open',
          messages: [
            {
              id: generateId('tm-'),
              ticketId: 'pending',
              userId: ticket.customerId,
              userName: ticket.customerName,
              userRole: 'customer',
              message: ticket.description,
              isInternal: false,
              createdAt: now,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ supportTickets: [newTicket, ...state.supportTickets] }));
        return newTicket;
      },

      updateTicketStatus: (ticketId, status, resolution) => {
        const now = new Date().toISOString();
        set((state) => ({
          supportTickets: state.supportTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status,
                  resolution: resolution ?? t.resolution,
                  resolvedAt: status === 'resolved' || status === 'closed' ? now : t.resolvedAt,
                  updatedAt: now,
                }
              : t
          ),
        }));
      },

      escalateTicket: (ticketId, reason) => {
        const trimmed = reason.trim();
        if (!trimmed) {
          return { ok: false, message: 'Escalation reason is required.' };
        }
        const existing = get().supportTickets.find((t) => t.id === ticketId);
        if (!existing) {
          return { ok: false, message: 'Ticket not found.' };
        }
        if (existing.isEscalated) {
          return { ok: false, message: 'Ticket is already escalated.' };
        }
        if (existing.status === 'resolved' || existing.status === 'closed') {
          return { ok: false, message: 'Resolved or closed tickets cannot be escalated.' };
        }
        const now = new Date().toISOString();
        set((state) => ({
          supportTickets: state.supportTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  isEscalated: true,
                  escalationReason: trimmed,
                  escalatedAt: now,
                  updatedAt: now,
                }
              : t
          ),
        }));
        return { ok: true, message: `Ticket ${existing.ticketNumber} escalated.` };
      },

      assignTicket: (ticketId, staffName) => {
        const now = new Date().toISOString();
        set((state) => ({
          supportTickets: state.supportTickets.map((t) =>
            t.id === ticketId ? { ...t, assignedTo: staffName, assignedAt: now, status: 'in_progress', updatedAt: now } : t
          ),
        }));
      },

      addTicketMessage: (ticketId, msg) => {
        const now = new Date().toISOString();
        set((state) => ({
          supportTickets: state.supportTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  updatedAt: now,
                  messages: [
                    ...t.messages,
                    {
                      id: generateId('tm-'),
                      ticketId,
                      userId: msg.userId,
                      userName: msg.userName,
                      userRole: msg.userRole,
                      message: msg.message,
                      isInternal: Boolean(msg.isInternal),
                      createdAt: now,
                    },
                  ],
                }
              : t
          ),
        }));
      },

      addFAQ: (faq) => {
        set((state) => ({
          faqs: [{ ...faq, id: generateId('faq-'), updatedAt: new Date().toISOString().slice(0, 10) }, ...state.faqs],
        }));
      },

      toggleFAQPublished: (id) => {
        set((state) => ({
          faqs: state.faqs.map((f) => (f.id === id ? { ...f, isPublished: !f.isPublished } : f)),
        }));
      },

      addCampaign: (campaign) => {
        const now = new Date().toISOString();
        set((state) => ({
          campaigns: [
            {
              ...campaign,
              id: generateId('camp-'),
              spent: 0,
              metrics: { impressions: 1200, clicks: 240, conversions: 42, revenue: 21500, roi: 2.1 },
              createdAt: now,
              updatedAt: now,
            },
            ...state.campaigns,
          ],
        }));
      },

      updateCampaignStatus: (id, status) => {
        set((state) => ({
          campaigns: state.campaigns.map((c) => (c.id === id ? { ...c, status, updatedAt: new Date().toISOString() } : c)),
        }));
      },

      addCoupon: (coupon) => {
        set((state) => ({
          coupons: [{ ...coupon, id: generateId('coup-'), usedCount: 0, createdAt: new Date().toISOString() }, ...state.coupons],
        }));
      },

      toggleCouponActive: (id) => {
        set((state) => ({
          coupons: state.coupons.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c)),
        }));
      },

      createRestaurantCoupon: (restaurantId, input) => {
        const err = validateRestaurantCouponInput(input, get().coupons, restaurantId);
        if (err) return { ok: false, message: err };
        const created: Coupon = {
          id: generateId('coup-'),
          code: input.code.trim().toUpperCase(),
          name: input.name.trim(),
          description: input.description.trim(),
          type: input.type,
          value: Math.round(input.value),
          minimumOrder: Math.round(input.minimumOrder),
          maximumDiscount:
            input.maximumDiscount !== undefined ? Math.round(input.maximumDiscount) : undefined,
          usageLimit: Math.round(input.usageLimit),
          usedCount: 0,
          userLimit: Math.round(input.userLimit),
          validFrom: input.validFrom,
          validUntil: input.validUntil,
          applicableRestaurants: [restaurantId],
          isActive: input.isActive,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ coupons: [created, ...state.coupons] }));
        return { ok: true, message: `Created coupon ${created.code}!`, data: created };
      },

      updateRestaurantCoupon: (id, restaurantId, input) => {
        const existing = get().coupons.find(
          (c) => c.id === id && c.applicableRestaurants?.includes(restaurantId)
        );
        if (!existing) return { ok: false, message: 'Restaurant coupon not found.' };
        const err = validateRestaurantCouponInput(input, get().coupons, restaurantId, id);
        if (err) return { ok: false, message: err };
        const normalizedCode = input.code.trim().toUpperCase();
        set((state) => ({
          coupons: state.coupons.map((c) =>
            c.id === id
              ? {
                  ...c,
                  code: normalizedCode,
                  name: input.name.trim(),
                  description: input.description.trim(),
                  type: input.type,
                  value: Math.round(input.value),
                  minimumOrder: Math.round(input.minimumOrder),
                  maximumDiscount:
                    input.maximumDiscount !== undefined
                      ? Math.round(input.maximumDiscount)
                      : undefined,
                  usageLimit: Math.round(input.usageLimit),
                  userLimit: Math.round(input.userLimit),
                  validFrom: input.validFrom,
                  validUntil: input.validUntil,
                  isActive: input.isActive,
                }
              : c
          ),
        }));
        return { ok: true, message: `Updated coupon ${normalizedCode}!` };
      },

      toggleRestaurantCouponActive: (id, restaurantId) => {
        const existing = get().coupons.find(
          (c) => c.id === id && c.applicableRestaurants?.includes(restaurantId)
        );
        if (!existing) return { ok: false, message: 'Restaurant coupon not found.' };
        const nextActive = !existing.isActive;
        set((state) => ({
          coupons: state.coupons.map((c) => (c.id === id ? { ...c, isActive: nextActive } : c)),
        }));
        return {
          ok: true,
          message: `Coupon ${existing.code} ${nextActive ? 'enabled' : 'disabled'}.`,
        };
      },

      addBanner: (banner) => {
        set((state) => ({ banners: [{ ...banner, id: generateId('ban-') }, ...state.banners] }));
      },

      toggleBannerActive: (id) => {
        set((state) => ({
          banners: state.banners.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b)),
        }));
      },

      broadcastPromoNotification: (title, message) => {
        const now = new Date().toISOString();
        const customers = get().users.filter((u) => u.role === 'customer');
        const newNotifs: Notification[] = customers.map((c) => ({
          id: generateId('notif-'),
          userId: c.id,
          type: 'promo_offer',
          title,
          message,
          isRead: false,
          actionUrl: '/explore/restaurants',
          createdAt: now,
        }));
        set((state) => ({ notifications: [...newNotifs, ...state.notifications] }));
      },

      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        }));
      },

      markAllNotificationsRead: (userId) => {
        set((state) => ({
          notifications: state.notifications.map((n) => (n.userId === userId ? { ...n, isRead: true } : n)),
        }));
      },

      resetDemoState: () => set({ ...initialData() }),
    }),
    {
      name: STORAGE_KEYS.platformState,
      storage: createJSONStorage(() => localStorage),
    }
  )
);
