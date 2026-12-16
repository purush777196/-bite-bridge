import { MOCK_FOOD_ITEMS, MOCK_RESTAURANTS } from '@/mocks/catalog';
import { MOCK_COUPONS, MOCK_PLATFORM_SETTINGS } from '@/mocks/engagement';
import { MOCK_ORDERS } from '@/mocks/operations';
import { MOCK_ADDRESSES } from '@/mocks/users';
import type { Order, OrderItem, PaymentMethod, Restaurant, SelectedCustomization } from '@/types';
import { generateId } from '@/utils';
import {
  evaluateMinimumOrderRequirement,
  validateMinimumOrderConfig,
  type MinimumOrderConfigInput,
  type OrderFulfillmentType,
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

const serverOrders = new Map<string, Order>(MOCK_ORDERS.map((o) => [o.id, { ...o }]));
const serverRestaurants = new Map<string, Restaurant>(MOCK_RESTAURANTS.map((r) => [r.id, { ...r }]));
const idempotencyCache = new Map<string, Order>();
const foodMap = new Map(MOCK_FOOD_ITEMS.map((f) => [f.id, f]));

export function getServerRestaurantMinimumOrder(
  restaurantId: string
): { ok: true; restaurant: Restaurant } | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  return { ok: true, restaurant };
}

export function updateServerRestaurantMinimumOrder(
  actorUserId: string,
  restaurantId: string,
  input: MinimumOrderConfigInput
): { ok: true; restaurant: Restaurant } | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  const err = validateMinimumOrderConfig(input);
  if (err) return { ok: false, status: 400, error: err };

  const updated: Restaurant = {
    ...restaurant,
    minimumOrderEnabled: input.minimumOrderEnabled,
    minimumOrder: Math.round(input.minimumOrder),
    pickupMinimumOrder: Math.round(input.pickupMinimumOrder),
    updatedAt: new Date().toISOString(),
  };
  serverRestaurants.set(restaurantId, updated);
  return { ok: true, restaurant: updated };
}

export function getServerRestaurantDailyCapacity(
  restaurantId: string,
  now: Date = new Date()
):
  | { ok: true; restaurant: Restaurant; status: ReturnType<typeof evaluateDailyOrderCapacity> }
  | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  return {
    ok: true,
    restaurant,
    status: evaluateDailyOrderCapacity(restaurant, Array.from(serverOrders.values()), now),
  };
}

export function updateServerRestaurantDailyCapacity(
  actorUserId: string,
  restaurantId: string,
  input: DailyCapacityConfigInput
): { ok: true; restaurant: Restaurant } | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  const err = validateDailyCapacityConfig(input);
  if (err) return { ok: false, status: 400, error: err };

  const updated: Restaurant = {
    ...restaurant,
    dailyOrderLimitEnabled: input.dailyOrderLimitEnabled,
    maxDailyOrders: Math.round(input.maxDailyOrders),
    updatedAt: new Date().toISOString(),
  };
  serverRestaurants.set(restaurantId, updated);
  return { ok: true, restaurant: updated };
}

function reconcilePauseIfExpired(restaurant: Restaurant, now: Date): Restaurant {
  const pauseStatus = evaluateOrderPauseStatus(restaurant, now);
  if (pauseStatus.expired) {
    const cleared: Restaurant = {
      ...restaurant,
      orderPause: undefined,
      updatedAt: now.toISOString(),
    };
    serverRestaurants.set(restaurant.id, cleared);
    return cleared;
  }
  return restaurant;
}

export function getServerRestaurantPauseStatus(
  restaurantId: string,
  now: Date = new Date()
):
  | { ok: true; restaurant: Restaurant; pause: ReturnType<typeof evaluateOrderPauseStatus> }
  | { ok: false; status: number; error: string } {
  const raw = serverRestaurants.get(restaurantId);
  if (!raw) return { ok: false, status: 404, error: 'Restaurant not found.' };
  const restaurant = reconcilePauseIfExpired(raw, now);
  return {
    ok: true,
    restaurant,
    pause: evaluateOrderPauseStatus(restaurant, now),
  };
}

export function pauseServerRestaurantOrders(
  actorUserId: string,
  restaurantId: string,
  input: OrderPauseInput,
  now: Date = new Date()
): { ok: true; restaurant: Restaurant } | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  const err = validatePauseInput(input);
  if (err) return { ok: false, status: 400, error: err };

  const updated: Restaurant = {
    ...restaurant,
    orderPause: buildOrderPauseRecord(input, now),
    updatedAt: now.toISOString(),
  };
  serverRestaurants.set(restaurantId, updated);
  return { ok: true, restaurant: updated };
}

export function resumeServerRestaurantOrders(
  actorUserId: string,
  restaurantId: string,
  now: Date = new Date()
): { ok: true; restaurant: Restaurant } | { ok: false; status: number; error: string } {
  const restaurant = serverRestaurants.get(restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  const updated: Restaurant = {
    ...restaurant,
    orderPause: undefined,
    updatedAt: now.toISOString(),
  };
  serverRestaurants.set(restaurantId, updated);
  return { ok: true, restaurant: updated };
}

/**
 * Atomically checks capacity and confirms an order in a single synchronous
 * step so concurrent calls cannot overshoot maxDailyOrders.
 */
export function acceptServerOrderWithCapacity(
  actorUserId: string,
  orderId: string,
  now: Date = new Date()
): { ok: true; order: Order } | { ok: false; status: number; error: string } {
  const order = serverOrders.get(orderId);
  if (!order) return { ok: false, status: 404, error: 'Order not found.' };
  const restaurant = serverRestaurants.get(order.restaurantId);
  if (!restaurant) return { ok: false, status: 404, error: 'Restaurant not found.' };
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  if (order.status !== 'pending') {
    return { ok: false, status: 409, error: `Order is already in "${order.status}" state.` };
  }

  const activeRestaurant = reconcilePauseIfExpired(restaurant, now);
  const pauseStatus = evaluateOrderPauseStatus(activeRestaurant, now);
  if (pauseStatus.isPaused) {
    return {
      ok: false,
      status: 409,
      error: `Order acceptance is temporarily paused: ${pauseStatus.reason}.`,
    };
  }

  const cap = evaluateDailyOrderCapacity(activeRestaurant, Array.from(serverOrders.values()), now);
  if (cap.capacityReached) {
    return {
      ok: false,
      status: 409,
      error: `Daily order capacity reached (${cap.acceptedTodayCount}/${cap.maxDailyOrders} accepted today).`,
    };
  }

  const isoNow = now.toISOString();
  const confirmed: Order = {
    ...order,
    status: 'confirmed',
    updatedAt: isoNow,
    statusHistory: [
      ...order.statusHistory,
      { status: 'confirmed', timestamp: isoNow, updatedBy: actorUserId, note: 'Accepted by Restaurant' },
    ],
  };
  serverOrders.set(orderId, confirmed);
  return { ok: true, order: confirmed };
}

export function resolveCheckoutActorId(req: Request): string | null {
  return req.headers.get('x-user-id')?.trim() || null;
}

export interface CheckoutLineInput {
  foodItemId: string;
  quantity: number;
  customizations?: SelectedCustomization[];
  specialInstructions?: string;
}

export interface CheckoutInput {
  userId: string;
  idempotencyKey: string;
  addressId: string;
  paymentMethod: PaymentMethod;
  orderType?: OrderFulfillmentType;
  couponCode?: string;
  specialInstructions?: string;
  items: CheckoutLineInput[];
}

export function executeAtomicCheckout(
  input: CheckoutInput
): { ok: true; order: Order; replayed: boolean } | { ok: false; status: number; error: string } {
  const idemKey = `${input.userId}:${input.idempotencyKey}`;
  const cached = idempotencyCache.get(idemKey);
  if (cached) {
    return { ok: true, order: cached, replayed: true };
  }

  const address = MOCK_ADDRESSES.find((a) => a.id === input.addressId);
  if (!address) {
    return { ok: false, status: 404, error: 'Delivery address not found.' };
  }
  if (address.userId !== input.userId) {
    return { ok: false, status: 403, error: 'Forbidden: address does not belong to customer.' };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, status: 400, error: 'Checkout requires at least one item.' };
  }

  const orderItems: OrderItem[] = [];
  let restaurantId: string | null = null;
  let subtotal = 0;

  for (const line of input.items) {
    const food = foodMap.get(line.foodItemId);
    if (!food) return { ok: false, status: 404, error: `Food item ${line.foodItemId} not found.` };
    if (!food.isAvailable) return { ok: false, status: 400, error: `${food.name} is unavailable.` };
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 25) {
      return { ok: false, status: 400, error: `Invalid quantity for ${food.name}.` };
    }

    if (restaurantId && restaurantId !== food.restaurantId) {
      return { ok: false, status: 409, error: 'All checkout items must belong to one restaurant.' };
    }
    restaurantId = food.restaurantId;

    let addonPrice = 0;
    const selections = line.customizations ?? [];
    for (const cust of food.customizations ?? []) {
      const sel = selections.find((s) => s.customizationId === cust.id);
      if (cust.required && (!sel || sel.optionIds.length === 0)) {
        return { ok: false, status: 400, error: `Missing required customization: ${cust.name}` };
      }
      if (sel) {
        for (const optId of sel.optionIds) {
          const opt = cust.options.find((o) => o.id === optId);
          if (!opt) return { ok: false, status: 400, error: `Invalid option ${optId}` };
          addonPrice += opt.price;
        }
      }
    }

    const unitTotal = food.price + addonPrice;
    subtotal += unitTotal * line.quantity;
    orderItems.push({
      id: generateId('oi-'),
      foodItemId: food.id,
      foodItem: food,
      quantity: line.quantity,
      customizations: selections,
      price: unitTotal,
      specialInstructions: line.specialInstructions?.trim(),
    });
  }

  if (!restaurantId) {
    return { ok: false, status: 400, error: 'Unable to resolve restaurant.' };
  }

  const rawRestaurant = serverRestaurants.get(restaurantId);
  if (rawRestaurant) {
    const now = new Date();
    const restaurant = reconcilePauseIfExpired(rawRestaurant, now);
    const pauseCheck = evaluateOrderPauseStatus(restaurant, now);
    if (pauseCheck.isPaused) {
      return {
        ok: false,
        status: 409,
        error: `Restaurant has temporarily paused new orders (${pauseCheck.reason}).`,
      };
    }
    const capCheck = evaluateDailyOrderCapacity(
      restaurant,
      Array.from(serverOrders.values()),
      now
    );
    if (capCheck.capacityReached) {
      return {
        ok: false,
        status: 409,
        error: `Restaurant has reached its daily order capacity (${capCheck.acceptedTodayCount}/${capCheck.maxDailyOrders}).`,
      };
    }
    const minCheck = evaluateMinimumOrderRequirement({
      restaurant,
      foodSubtotalBeforeExtras: subtotal,
      orderType: input.orderType ?? 'delivery',
    });
    if (!minCheck.met && minCheck.message) {
      return { ok: false, status: 400, error: minCheck.message };
    }
  }

  let discount = 0;
  let couponId: string | undefined;
  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const coupon = MOCK_COUPONS.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!coupon) return { ok: false, status: 400, error: `Invalid or inactive coupon: ${code}` };
    if (subtotal < coupon.minimumOrder) {
      return { ok: false, status: 400, error: `Coupon ${code} requires minimum order ₹${coupon.minimumOrder}.` };
    }
    couponId = coupon.id;
    if (coupon.type === 'fixed') discount = coupon.value;
    else if (coupon.type === 'percentage') {
      discount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
    }
  }

  const deliveryFee =
    subtotal >= MOCK_PLATFORM_SETTINGS.freeDeliveryThreshold ? 0 : MOCK_PLATFORM_SETTINGS.baseDeliveryFee;
  const tax = Math.round(subtotal * (MOCK_PLATFORM_SETTINGS.gstRate / 100));
  const total = Math.max(0, subtotal + deliveryFee + tax - discount);
  const now = new Date().toISOString();

  const order: Order = {
    id: generateId('ord-'),
    orderNumber: `BB-${Math.floor(100000 + Math.random() * 900000)}`,
    customerId: input.userId,
    restaurantId,
    items: orderItems,
    status: 'pending',
    statusHistory: [{ status: 'pending', timestamp: now, updatedBy: input.userId, note: 'Order placed via checkout API' }],
    subtotal,
    deliveryFee,
    tax,
    discount,
    total,
    paymentStatus: input.paymentMethod === 'cod' ? 'pending' : 'paid',
    paymentMethod: input.paymentMethod,
    paymentId: input.paymentMethod === 'cod' ? undefined : generateId('pay-'),
    address,
    couponId,
    couponDiscount: discount || undefined,
    specialInstructions: input.specialInstructions?.trim(),
    otp: String(Math.floor(1000 + Math.random() * 9000)),
    createdAt: now,
    updatedAt: now,
  };

  serverOrders.set(order.id, order);
  idempotencyCache.set(idemKey, order);
  return { ok: true, order, replayed: false };
}

export function listServerOrdersForCustomer(userId: string): Order[] {
  return Array.from(serverOrders.values()).filter((o) => o.customerId === userId);
}

export function getServerOrderById(orderId: string): Order | null {
  return serverOrders.get(orderId) ?? null;
}

export function buildAuthorizedReorder(order: Order) {
  const availableItems: Array<{
    foodItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    customizations: SelectedCustomization[];
    specialInstructions?: string;
  }> = [];
  const unavailableNames: string[] = [];

  for (const item of order.items) {
    const liveFood = foodMap.get(item.foodItemId);
    if (!liveFood || !liveFood.isAvailable) {
      unavailableNames.push(item.foodItem.name);
      continue;
    }
    availableItems.push({
      foodItemId: liveFood.id,
      name: liveFood.name,
      quantity: item.quantity,
      unitPrice: liveFood.price,
      customizations: item.customizations,
      specialInstructions: item.specialInstructions,
    });
  }

  return {
    restaurantId: order.restaurantId,
    items: availableItems,
    unavailableItems: unavailableNames,
  };
}
