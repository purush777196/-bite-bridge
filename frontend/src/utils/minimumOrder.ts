import type { Restaurant } from '@/types';

export type OrderFulfillmentType = 'delivery' | 'pickup';

export interface MinimumOrderConfigInput {
  minimumOrderEnabled: boolean;
  minimumOrder: number;
  pickupMinimumOrder: number;
}

export interface MinimumOrderEvaluation {
  enabled: boolean;
  orderType: OrderFulfillmentType;
  requiredMinimum: number;
  foodSubtotal: number;
  met: boolean;
  remainingAmount: number;
  message: string | null;
}

export function validateMinimumOrderConfig(input: MinimumOrderConfigInput): string | null {
  if (!Number.isFinite(input.minimumOrder) || input.minimumOrder < 0) {
    return 'Delivery minimum order value must be ₹0 or higher.';
  }
  if (!Number.isFinite(input.pickupMinimumOrder) || input.pickupMinimumOrder < 0) {
    return 'Pickup minimum order value must be ₹0 or higher.';
  }
  if (input.minimumOrder > 50000 || input.pickupMinimumOrder > 50000) {
    return 'Minimum order value cannot exceed ₹50,000.';
  }
  return null;
}

/**
 * Evaluates minimum order requirement strictly against food subtotal
 * before discounts, taxes, and delivery charges.
 */
export function evaluateMinimumOrderRequirement(input: {
  restaurant: Pick<Restaurant, 'name' | 'minimumOrder' | 'minimumOrderEnabled' | 'pickupMinimumOrder'>;
  foodSubtotalBeforeExtras: number;
  orderType?: OrderFulfillmentType;
}): MinimumOrderEvaluation {
  const orderType = input.orderType ?? 'delivery';
  const enabled = input.restaurant.minimumOrderEnabled ?? true;
  const requiredMinimum =
    orderType === 'pickup'
      ? Math.max(0, input.restaurant.pickupMinimumOrder ?? 0)
      : Math.max(0, input.restaurant.minimumOrder ?? 0);
  const foodSubtotal = Math.max(0, Math.round(input.foodSubtotalBeforeExtras));

  if (!enabled || requiredMinimum <= 0) {
    return {
      enabled,
      orderType,
      requiredMinimum: enabled ? requiredMinimum : 0,
      foodSubtotal,
      met: true,
      remainingAmount: 0,
      message: null,
    };
  }

  const remainingAmount = Math.max(0, requiredMinimum - foodSubtotal);
  const met = remainingAmount === 0;
  return {
    enabled,
    orderType,
    requiredMinimum,
    foodSubtotal,
    met,
    remainingAmount,
    message: met
      ? null
      : `Add ₹${remainingAmount} more in food items to meet the ₹${requiredMinimum} ${orderType} minimum order for ${input.restaurant.name} (before discounts, taxes, and delivery fees).`,
  };
}
