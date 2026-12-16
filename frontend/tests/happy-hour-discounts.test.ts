import test from 'node:test';
import assert from 'node:assert/strict';
import type { FoodItem, HappyHourDiscount } from '@/types';
import {
  calculateDiscountedPrice,
  evaluateHappyHourStatus,
  findHappyHourOverlap,
  validateHappyHourDiscount,
} from '@/utils/happyHourDiscounts';

const SAMPLE_ITEMS: FoodItem[] = [
  {
    id: 'item-1',
    restaurantId: 'rest-1',
    categoryId: 'cat-1',
    name: 'Butter Chicken',
    description: 'Rich tomato gravy',
    price: 350,
    image: '',
    isVeg: false,
    isAvailable: true,
    preparationTime: 20,
    tags: [],
    rating: 4.8,
    reviewCount: 10,
    orderCount: 25,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'item-2',
    restaurantId: 'rest-1',
    categoryId: 'cat-2',
    name: 'Garlic Naan',
    description: 'Woodfired naan',
    price: 80,
    image: '',
    isVeg: true,
    isAvailable: true,
    preparationTime: 10,
    tags: [],
    rating: 4.7,
    reviewCount: 5,
    orderCount: 40,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

test('calculateDiscountedPrice computes percentage and fixed savings accurately without negatives', () => {
  const pct = calculateDiscountedPrice(350, 'percentage', 20);
  assert.equal(pct.originalPrice, 350);
  assert.equal(pct.savings, 70);
  assert.equal(pct.discountedPrice, 280);
  assert.equal(pct.savingsPercent, 20);

  const fixed = calculateDiscountedPrice(350, 'fixed', 50);
  assert.equal(fixed.discountedPrice, 300);
  assert.equal(fixed.savings, 50);

  const clamped = calculateDiscountedPrice(80, 'fixed', 150);
  assert.equal(clamped.discountedPrice, 0);
  assert.equal(clamped.savings, 80);
});

test('evaluateHappyHourStatus computes Active, Upcoming, Expired, and Disabled from local time', () => {
  const wednesdayMorning = new Date(2026, 11, 16, 10, 30); // Wed 10:30 local time
  const wednesdayAfternoon = new Date(2026, 11, 16, 16, 0); // Wed 16:00
  const wednesdayNight = new Date(2026, 11, 16, 20, 0); // Wed 20:00

  const base: Pick<HappyHourDiscount, 'isEnabled' | 'days' | 'startTime' | 'endTime'> = {
    isEnabled: true,
    days: ['Wed', 'Fri'],
    startTime: '15:00',
    endTime: '18:00',
  };

  assert.equal(evaluateHappyHourStatus(base, wednesdayMorning).status, 'Upcoming');
  assert.equal(evaluateHappyHourStatus(base, wednesdayAfternoon).status, 'Active');
  assert.equal(evaluateHappyHourStatus(base, wednesdayNight).status, 'Expired');
  assert.equal(evaluateHappyHourStatus({ ...base, isEnabled: false }, wednesdayAfternoon).status, 'Disabled');
});

test('validateHappyHourDiscount rejects negative prices, invalid time windows, and overlaps', () => {
  const existing: HappyHourDiscount[] = [
    {
      id: 'hh-existing',
      restaurantId: 'rest-1',
      name: 'Category Afternoon Deal',
      targetType: 'categories',
      targetIds: ['cat-2'],
      discountType: 'percentage',
      discountValue: 15,
      days: ['Mon', 'Wed'],
      startTime: '15:00',
      endTime: '18:00',
      isEnabled: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  // Negative final price check (fixed ₹100 off an ₹80 item)
  const negErr = validateHappyHourDiscount(
    {
      restaurantId: 'rest-1',
      name: 'Too Deep Fixed Discount',
      targetType: 'items',
      targetIds: ['item-2'],
      discountType: 'fixed',
      discountValue: 100,
      days: ['Tue'],
      startTime: '12:00',
      endTime: '14:00',
      isEnabled: true,
    },
    existing,
    SAMPLE_ITEMS
  );
  assert.ok(negErr && negErr.includes('negative final price'));

  // Invalid time range check (end <= start)
  const timeErr = validateHappyHourDiscount(
    {
      restaurantId: 'rest-1',
      name: 'Bad Time Window',
      targetType: 'items',
      targetIds: ['item-1'],
      discountType: 'percentage',
      discountValue: 10,
      days: ['Tue'],
      startTime: '18:00',
      endTime: '15:00',
      isEnabled: true,
    },
    existing,
    SAMPLE_ITEMS
  );
  assert.ok(timeErr && timeErr.includes('End time must be later'));

  // Cross item/category overlap check
  const overlap = findHappyHourOverlap(
    {
      restaurantId: 'rest-1',
      name: 'Overlapping Item Deal',
      targetType: 'items',
      targetIds: ['item-2'],
      discountType: 'fixed',
      discountValue: 20,
      days: ['Wed'],
      startTime: '17:00',
      endTime: '19:00',
      isEnabled: true,
    },
    existing,
    SAMPLE_ITEMS
  );
  assert.equal(overlap?.id, 'hh-existing');

  // Non-overlapping window succeeds
  const validErr = validateHappyHourDiscount(
    {
      restaurantId: 'rest-1',
      name: 'Non-Overlapping Dinner Deal',
      targetType: 'items',
      targetIds: ['item-2'],
      discountType: 'fixed',
      discountValue: 20,
      days: ['Wed'],
      startTime: '18:00',
      endTime: '20:00',
      isEnabled: true,
    },
    existing,
    SAMPLE_ITEMS
  );
  assert.equal(validErr, null);
});
