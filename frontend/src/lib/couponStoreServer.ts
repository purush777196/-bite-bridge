import { MOCK_COUPONS } from '@/mocks/engagement';
import { MOCK_RESTAURANTS } from '@/mocks/catalog';
import type { Coupon } from '@/types';
import { generateId } from '@/utils';
import {
  calculateCouponDiscountAmount,
  validateRestaurantCouponInput,
  type RestaurantCouponInput,
} from '@/utils/restaurantCoupons';

const coupons = new Map<string, Coupon>(MOCK_COUPONS.map((c) => [c.id, { ...c }]));
const userUsage = new Map<string, number>();

function verifyRestaurantOwner(
  actorUserId: string,
  restaurantId: string
): { ok: true } | { ok: false; status: number; error: string } {
  const restaurant = MOCK_RESTAURANTS.find((r) => r.id === restaurantId);
  if (!restaurant) {
    return { ok: false, status: 404, error: `Restaurant ${restaurantId} not found.` };
  }
  if (restaurant.ownerId !== actorUserId) {
    return { ok: false, status: 403, error: 'Forbidden: you do not own this restaurant.' };
  }
  return { ok: true };
}

export function listActiveCoupons(): Coupon[] {
  const now = Date.now();
  return Array.from(coupons.values()).filter(
    (c) =>
      c.isActive &&
      c.usedCount < c.usageLimit &&
      new Date(c.validFrom).getTime() <= now &&
      new Date(c.validUntil).getTime() >= now
  );
}

export function listRestaurantCouponsServer(
  actorUserId: string,
  restaurantId: string
): { ok: true; coupons: Coupon[] } | { ok: false; status: number; error: string } {
  const auth = verifyRestaurantOwner(actorUserId, restaurantId);
  if (!auth.ok) return auth;
  const list = Array.from(coupons.values()).filter((c) =>
    c.applicableRestaurants?.includes(restaurantId)
  );
  return { ok: true, coupons: list };
}

export function createRestaurantCouponServer(
  actorUserId: string,
  restaurantId: string,
  input: RestaurantCouponInput
): { ok: true; coupon: Coupon } | { ok: false; status: number; error: string } {
  const auth = verifyRestaurantOwner(actorUserId, restaurantId);
  if (!auth.ok) return auth;
  const err = validateRestaurantCouponInput(
    input,
    Array.from(coupons.values()),
    restaurantId
  );
  if (err) return { ok: false, status: 400, error: err };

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
  coupons.set(created.id, created);
  return { ok: true, coupon: created };
}

export function updateRestaurantCouponServer(
  actorUserId: string,
  restaurantId: string,
  couponId: string,
  input: RestaurantCouponInput
): { ok: true; coupon: Coupon } | { ok: false; status: number; error: string } {
  const auth = verifyRestaurantOwner(actorUserId, restaurantId);
  if (!auth.ok) return auth;

  const existing = coupons.get(couponId);
  if (!existing || !existing.applicableRestaurants?.includes(restaurantId)) {
    return { ok: false, status: 404, error: 'Restaurant coupon not found.' };
  }

  const err = validateRestaurantCouponInput(
    input,
    Array.from(coupons.values()),
    restaurantId,
    couponId
  );
  if (err) return { ok: false, status: 400, error: err };

  const updated: Coupon = {
    ...existing,
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    description: input.description.trim(),
    type: input.type,
    value: Math.round(input.value),
    minimumOrder: Math.round(input.minimumOrder),
    maximumDiscount:
      input.maximumDiscount !== undefined ? Math.round(input.maximumDiscount) : undefined,
    usageLimit: Math.round(input.usageLimit),
    userLimit: Math.round(input.userLimit),
    validFrom: input.validFrom,
    validUntil: input.validUntil,
    isActive: input.isActive,
  };
  coupons.set(couponId, updated);
  return { ok: true, coupon: updated };
}

export function toggleRestaurantCouponServer(
  actorUserId: string,
  restaurantId: string,
  couponId: string
): { ok: true; coupon: Coupon } | { ok: false; status: number; error: string } {
  const auth = verifyRestaurantOwner(actorUserId, restaurantId);
  if (!auth.ok) return auth;

  const existing = coupons.get(couponId);
  if (!existing || !existing.applicableRestaurants?.includes(restaurantId)) {
    return { ok: false, status: 404, error: 'Restaurant coupon not found.' };
  }
  const updated: Coupon = { ...existing, isActive: !existing.isActive };
  coupons.set(couponId, updated);
  return { ok: true, coupon: updated };
}

export function validateCouponForCheckout(input: {
  userId: string;
  code: string;
  subtotal: number;
  restaurantId?: string;
  deliveryFee?: number;
  redeem?: boolean;
}):
  | { ok: true; coupon: Coupon; discount: number; freeDelivery: boolean }
  | { ok: false; status: number; error: string } {
  const normalized = input.code.trim().toUpperCase();
  const candidates = Array.from(coupons.values()).filter(
    (c) => c.code.toUpperCase() === normalized
  );
  const coupon =
    (input.restaurantId
      ? candidates.find((c) => c.applicableRestaurants?.includes(input.restaurantId!))
      : undefined) ?? candidates[0];

  if (!coupon) {
    return { ok: false, status: 404, error: `Coupon ${normalized} not found.` };
  }
  if (!coupon.isActive) {
    return { ok: false, status: 400, error: `Coupon ${normalized} is inactive.` };
  }

  const now = Date.now();
  if (new Date(coupon.validFrom).getTime() > now) {
    return { ok: false, status: 400, error: `Coupon ${normalized} is not active yet.` };
  }
  if (new Date(coupon.validUntil).getTime() < now) {
    return { ok: false, status: 400, error: `Coupon ${normalized} has expired.` };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, status: 409, error: `Coupon ${normalized} has reached its total usage limit.` };
  }

  const usageKey = `${input.userId}:${coupon.id}`;
  const usedByUser = userUsage.get(usageKey) ?? 0;
  if (usedByUser >= coupon.userLimit) {
    return { ok: false, status: 409, error: `You have already reached the usage limit for ${normalized}.` };
  }

  if (
    coupon.applicableRestaurants?.length &&
    input.restaurantId &&
    !coupon.applicableRestaurants.includes(input.restaurantId)
  ) {
    return { ok: false, status: 400, error: `Coupon ${normalized} is not valid for this restaurant.` };
  }

  const calc = calculateCouponDiscountAmount(coupon, input.subtotal, input.deliveryFee ?? 0);
  if (!calc.eligible) {
    return { ok: false, status: 400, error: calc.reason ?? `Coupon ${normalized} is not applicable.` };
  }

  if (input.redeem) {
    coupon.usedCount += 1;
    userUsage.set(usageKey, usedByUser + 1);
  }

  return { ok: true, coupon, discount: calc.discount, freeDelivery: calc.freeDelivery };
}
