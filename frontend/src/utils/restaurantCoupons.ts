import type { Coupon } from '@/types';

export type RestaurantCouponStatus = 'Active' | 'Upcoming' | 'Expired' | 'Disabled';

export interface RestaurantCouponInput {
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed';
  value: number;
  minimumOrder: number;
  maximumDiscount?: number;
  usageLimit: number;
  userLimit: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
}

const COUPON_CODE_RE = /^[A-Z0-9_-]{3,20}$/;

export function evaluateCouponStatus(
  coupon: Pick<Coupon, 'isActive' | 'validFrom' | 'validUntil'>,
  now: Date = new Date()
): RestaurantCouponStatus {
  if (!coupon.isActive) return 'Disabled';
  const nowMs = now.getTime();
  const startMs = new Date(coupon.validFrom).getTime();
  const endMs = new Date(coupon.validUntil).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 'Disabled';
  if (nowMs < startMs) return 'Upcoming';
  if (nowMs > endMs) return 'Expired';
  return 'Active';
}

export function getRemainingCouponUsage(coupon: Pick<Coupon, 'usageLimit' | 'usedCount'>): number {
  return Math.max(0, coupon.usageLimit - coupon.usedCount);
}

export function calculateCouponDiscountAmount(
  coupon: Coupon,
  subtotal: number,
  deliveryFee = 0,
  now: Date = new Date()
): { eligible: boolean; reason?: string; discount: number; freeDelivery: boolean } {
  if (!coupon.isActive) {
    return { eligible: false, reason: `Coupon ${coupon.code} is disabled.`, discount: 0, freeDelivery: false };
  }
  const nowMs = now.getTime();
  if (nowMs < new Date(coupon.validFrom).getTime()) {
    return { eligible: false, reason: `Coupon ${coupon.code} is not active yet.`, discount: 0, freeDelivery: false };
  }
  if (nowMs > new Date(coupon.validUntil).getTime()) {
    return { eligible: false, reason: `Coupon ${coupon.code} has expired.`, discount: 0, freeDelivery: false };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { eligible: false, reason: `Coupon ${coupon.code} usage limit reached.`, discount: 0, freeDelivery: false };
  }
  if (!Number.isFinite(subtotal) || subtotal < coupon.minimumOrder) {
    return {
      eligible: false,
      reason: `Minimum order ₹${coupon.minimumOrder} required for ${coupon.code}.`,
      discount: 0,
      freeDelivery: false,
    };
  }

  if (coupon.type === 'free_delivery') {
    return { eligible: true, discount: Math.max(0, deliveryFee), freeDelivery: true };
  }
  if (coupon.type === 'fixed') {
    const discount = Math.min(Math.round(coupon.value), Math.max(0, subtotal));
    return { eligible: true, discount, freeDelivery: false };
  }
  let discount = Math.round((subtotal * coupon.value) / 100);
  if (coupon.maximumDiscount && coupon.maximumDiscount > 0) {
    discount = Math.min(discount, coupon.maximumDiscount);
  }
  discount = Math.min(discount, Math.max(0, subtotal));
  return { eligible: true, discount, freeDelivery: false };
}

export function validateRestaurantCouponInput(
  input: RestaurantCouponInput,
  existingCoupons: Coupon[],
  restaurantId: string,
  editingCouponId?: string
): string | null {
  const normalizedCode = input.code.trim().toUpperCase();
  if (!COUPON_CODE_RE.test(normalizedCode)) {
    return 'Coupon code must be 3–20 uppercase letters, numbers, underscores, or hyphens.';
  }
  if (!input.name.trim()) {
    return 'Coupon title is required.';
  }
  if (!input.description.trim()) {
    return 'Coupon description is required.';
  }

  const duplicate = existingCoupons.find((c) => {
    if (c.id === editingCouponId) return false;
    if (c.code.trim().toUpperCase() !== normalizedCode) return false;
    return !c.applicableRestaurants?.length || c.applicableRestaurants.includes(restaurantId);
  });
  if (duplicate) {
    return `Coupon code "${normalizedCode}" already exists for this restaurant.`;
  }

  if (!Number.isFinite(input.value) || input.value <= 0) {
    return 'Discount value must be greater than 0.';
  }
  if (input.type === 'percentage' && input.value > 99) {
    return 'Percentage discount must be between 1% and 99%.';
  }
  if (input.type === 'fixed' && input.value > 50000) {
    return 'Fixed discount cannot exceed ₹50,000.';
  }
  if (!Number.isFinite(input.minimumOrder) || input.minimumOrder < 0) {
    return 'Minimum order value cannot be negative.';
  }
  if (
    input.maximumDiscount !== undefined &&
    (!Number.isFinite(input.maximumDiscount) || input.maximumDiscount <= 0)
  ) {
    return 'Maximum discount amount must be greater than ₹0.';
  }

  const startMs = new Date(input.validFrom).getTime();
  const endMs = new Date(input.validUntil).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return 'Valid start date and expiry date are required.';
  }
  if (endMs <= startMs) {
    return 'Expiry date must be later than start date.';
  }

  if (!Number.isInteger(input.usageLimit) || input.usageLimit < 1) {
    return 'Total usage limit must be at least 1.';
  }
  if (!Number.isInteger(input.userLimit) || input.userLimit < 1) {
    return 'Per-customer usage limit must be at least 1.';
  }
  if (input.userLimit > input.usageLimit) {
    return 'Per-customer limit cannot exceed the total usage limit.';
  }

  return null;
}
