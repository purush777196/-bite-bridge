import type {
  FoodItem,
  HappyHourDiscount,
  HappyHourDiscountType,
  HappyHourStatus,
  Weekday,
} from '@/types';

const JS_DAY_TO_WEEKDAY: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseTimeToMinutes(timeStr: string): number | null {
  if (!TIME_RE.test(timeStr)) return null;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function resolveTargetedFoodItems(
  discount: Pick<HappyHourDiscount, 'restaurantId' | 'targetType' | 'targetIds'>,
  foodItems: FoodItem[]
): FoodItem[] {
  const restItems = foodItems.filter((f) => f.restaurantId === discount.restaurantId);
  if (discount.targetType === 'categories') {
    return restItems.filter((f) => discount.targetIds.includes(f.categoryId));
  }
  return restItems.filter((f) => discount.targetIds.includes(f.id));
}

export function calculateDiscountedPrice(
  originalPrice: number,
  discountType: HappyHourDiscountType,
  discountValue: number
): {
  originalPrice: number;
  discountedPrice: number;
  savings: number;
  savingsPercent: number;
} {
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return { originalPrice: 0, discountedPrice: 0, savings: 0, savingsPercent: 0 };
  }
  const rawDiscount =
    discountType === 'percentage'
      ? Math.round((originalPrice * discountValue) / 100)
      : Math.round(discountValue);
  const clampedSavings = Math.max(0, Math.min(originalPrice, rawDiscount));
  const discountedPrice = Math.max(0, originalPrice - clampedSavings);
  const savingsPercent =
    originalPrice > 0 ? Math.round((clampedSavings / originalPrice) * 100) : 0;
  return {
    originalPrice,
    discountedPrice,
    savings: clampedSavings,
    savingsPercent,
  };
}

export function evaluateHappyHourStatus(
  discount: Pick<HappyHourDiscount, 'isEnabled' | 'days' | 'startTime' | 'endTime'>,
  now: Date
): { status: HappyHourStatus; detail: string } {
  if (!discount.isEnabled) {
    return { status: 'Disabled', detail: 'Paused by restaurant' };
  }
  const startMins = parseTimeToMinutes(discount.startTime);
  const endMins = parseTimeToMinutes(discount.endTime);
  if (startMins === null || endMins === null || startMins >= endMins || discount.days.length === 0) {
    return { status: 'Disabled', detail: 'Invalid schedule configuration' };
  }

  const todayIdx = now.getDay();
  const today = JS_DAY_TO_WEEKDAY[todayIdx];
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (discount.days.includes(today)) {
    if (nowMins >= startMins && nowMins < endMins) {
      return { status: 'Active', detail: `Live until ${discount.endTime}` };
    }
    if (nowMins < startMins) {
      return { status: 'Upcoming', detail: `Starts today at ${discount.startTime}` };
    }
    return { status: 'Expired', detail: `Ended today at ${discount.endTime}` };
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = JS_DAY_TO_WEEKDAY[(todayIdx + offset) % 7];
    if (discount.days.includes(nextDay)) {
      return {
        status: 'Upcoming',
        detail: `Next: ${offset === 1 ? 'Tomorrow' : nextDay} at ${discount.startTime}`,
      };
    }
  }

  return { status: 'Disabled', detail: 'No matching weekdays' };
}

export function findHappyHourOverlap(
  candidate: Omit<HappyHourDiscount, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  existingDiscounts: HappyHourDiscount[],
  foodItems: FoodItem[]
): HappyHourDiscount | null {
  if (!candidate.isEnabled) return null;
  const candStart = parseTimeToMinutes(candidate.startTime);
  const candEnd = parseTimeToMinutes(candidate.endTime);
  if (candStart === null || candEnd === null) return null;

  const candItems = new Set(resolveTargetedFoodItems(candidate, foodItems).map((f) => f.id));
  if (candItems.size === 0) return null;

  for (const existing of existingDiscounts) {
    if (existing.id === candidate.id) continue;
    if (existing.restaurantId !== candidate.restaurantId) continue;
    if (!existing.isEnabled) continue;

    const exStart = parseTimeToMinutes(existing.startTime);
    const exEnd = parseTimeToMinutes(existing.endTime);
    if (exStart === null || exEnd === null) continue;

    const sharesWeekday = candidate.days.some((d) => existing.days.includes(d));
    if (!sharesWeekday) continue;

    const overlapsTime = candStart < exEnd && exStart < candEnd;
    if (!overlapsTime) continue;

    const existingItems = resolveTargetedFoodItems(existing, foodItems);
    const sharesItem = existingItems.some((f) => candItems.has(f.id));
    if (sharesItem) return existing;
  }

  return null;
}

export function validateHappyHourDiscount(
  candidate: Omit<HappyHourDiscount, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  existingDiscounts: HappyHourDiscount[],
  foodItems: FoodItem[]
): string | null {
  if (!candidate.name.trim()) {
    return 'Discount schedule name is required.';
  }
  if (candidate.targetIds.length === 0) {
    return candidate.targetType === 'categories'
      ? 'Select at least one menu category.'
      : 'Select at least one menu item.';
  }
  const targetedItems = resolveTargetedFoodItems(candidate, foodItems);
  if (targetedItems.length === 0) {
    return 'No matching menu items found for the selected targets.';
  }
  if (candidate.days.length === 0) {
    return 'Select at least one applicable weekday.';
  }
  const startMins = parseTimeToMinutes(candidate.startTime);
  const endMins = parseTimeToMinutes(candidate.endTime);
  if (startMins === null || endMins === null) {
    return 'Enter valid start and end times (HH:mm).';
  }
  if (startMins >= endMins) {
    return 'End time must be later than start time.';
  }
  if (!Number.isFinite(candidate.discountValue) || candidate.discountValue <= 0) {
    return 'Discount value must be greater than 0.';
  }
  if (candidate.discountType === 'percentage' && candidate.discountValue >= 100) {
    return 'Percentage discount must be less than 100%.';
  }
  if (candidate.discountType === 'fixed') {
    const lowestPricedItem = targetedItems.find((item) => item.price - candidate.discountValue < 0);
    if (lowestPricedItem) {
      return `Fixed discount (₹${candidate.discountValue}) would cause a negative final price on "${lowestPricedItem.name}" (₹${lowestPricedItem.price}).`;
    }
  }
  const overlapping = findHappyHourOverlap(candidate, existingDiscounts, foodItems);
  if (overlapping) {
    return `Schedule overlaps with active/upcoming discount "${overlapping.name}" on matching items and time window.`;
  }
  return null;
}
