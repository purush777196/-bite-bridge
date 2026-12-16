import { MOCK_COUPONS } from '@/mocks/engagement';
import type { Coupon } from '@/types';

const coupons = new Map<string, Coupon>(MOCK_COUPONS.map((c) => [c.code.toUpperCase(), { ...c }]));
const userUsage = new Map<string, number>();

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
  const coupon = coupons.get(normalized);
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

  const usageKey = `${input.userId}:${normalized}`;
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

  if (input.subtotal < coupon.minimumOrder) {
    return {
      ok: false,
      status: 400,
      error: `Minimum order ₹${coupon.minimumOrder} required for ${normalized}.`,
    };
  }

  let discount = 0;
  let freeDelivery = false;
  if (coupon.type === 'fixed') {
    discount = Math.min(coupon.value, input.subtotal);
  } else if (coupon.type === 'percentage') {
    discount = Math.round((input.subtotal * coupon.value) / 100);
    if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
  } else if (coupon.type === 'free_delivery') {
    freeDelivery = true;
    discount = input.deliveryFee ?? 0;
  }

  if (input.redeem) {
    coupon.usedCount += 1;
    userUsage.set(usageKey, usedByUser + 1);
  }

  return { ok: true, coupon, discount, freeDelivery };
}
