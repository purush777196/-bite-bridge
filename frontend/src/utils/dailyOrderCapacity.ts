import type { Order, OrderStatus, Restaurant } from '@/types';

export interface DailyCapacityConfigInput {
  dailyOrderLimitEnabled: boolean;
  maxDailyOrders: number;
}

export interface DailyCapacityStatus {
  enabled: boolean;
  localDateKey: string;
  maxDailyOrders: number;
  acceptedTodayCount: number;
  remainingCapacity: number;
  utilizationPercent: number;
  isWarning80: boolean;
  capacityReached: boolean;
  badgeLabel: 'Disabled' | 'Active Limit' | 'Near Capacity' | 'Capacity Reached';
}

const EXCLUDED_CAPACITY_STATUSES = new Set<OrderStatus>(['pending', 'cancelled', 'refunded']);

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateDailyCapacityConfig(input: DailyCapacityConfigInput): string | null {
  if (!Number.isFinite(input.maxDailyOrders) || !Number.isInteger(input.maxDailyOrders)) {
    return 'Maximum daily orders must be a whole number.';
  }
  if (input.maxDailyOrders < 1) {
    return 'Maximum daily orders must be at least 1.';
  }
  if (input.maxDailyOrders > 10000) {
    return 'Maximum daily orders cannot exceed 10,000.';
  }
  return null;
}

function getOrderAcceptedTimestamp(order: Order): string {
  const confirmedEntry = order.statusHistory?.find((h) => h.status === 'confirmed');
  return confirmedEntry?.timestamp ?? order.createdAt;
}

/**
 * Counts accepted orders for the restaurant on the given local calendar date,
 * excluding pending, rejected/cancelled, and refunded orders.
 */
export function countAcceptedOrdersForLocalDate(
  orders: Order[],
  restaurantId: string,
  now: Date = new Date()
): number {
  const targetDateKey = toLocalDateKey(now);
  return orders.filter((order) => {
    if (order.restaurantId !== restaurantId) return false;
    if (EXCLUDED_CAPACITY_STATUSES.has(order.status)) return false;
    const ts = getOrderAcceptedTimestamp(order);
    const parsed = new Date(ts);
    if (Number.isNaN(parsed.getTime())) return false;
    return toLocalDateKey(parsed) === targetDateKey;
  }).length;
}

export function evaluateDailyOrderCapacity(
  restaurant: Pick<Restaurant, 'id' | 'dailyOrderLimitEnabled' | 'maxDailyOrders'>,
  orders: Order[],
  now: Date = new Date()
): DailyCapacityStatus {
  const enabled = Boolean(restaurant.dailyOrderLimitEnabled);
  const maxDailyOrders = Math.max(1, Math.round(restaurant.maxDailyOrders ?? 50));
  const localDateKey = toLocalDateKey(now);
  const acceptedTodayCount = countAcceptedOrdersForLocalDate(orders, restaurant.id, now);
  const remainingCapacity = enabled ? Math.max(0, maxDailyOrders - acceptedTodayCount) : maxDailyOrders;
  const utilizationPercent =
    maxDailyOrders > 0 ? Math.min(100, Math.round((acceptedTodayCount / maxDailyOrders) * 100)) : 0;
  const capacityReached = enabled && acceptedTodayCount >= maxDailyOrders;
  const isWarning80 = enabled && !capacityReached && utilizationPercent >= 80;

  let badgeLabel: DailyCapacityStatus['badgeLabel'] = 'Disabled';
  if (enabled) {
    if (capacityReached) badgeLabel = 'Capacity Reached';
    else if (isWarning80) badgeLabel = 'Near Capacity';
    else badgeLabel = 'Active Limit';
  }

  return {
    enabled,
    localDateKey,
    maxDailyOrders,
    acceptedTodayCount,
    remainingCapacity,
    utilizationPercent,
    isWarning80,
    capacityReached,
    badgeLabel,
  };
}
