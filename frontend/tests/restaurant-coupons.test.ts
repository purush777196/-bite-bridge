import test from 'node:test';
import assert from 'node:assert/strict';
import type { Coupon } from '@/types';
import {
  calculateCouponDiscountAmount,
  evaluateCouponStatus,
  getRemainingCouponUsage,
  validateRestaurantCouponInput,
} from '@/utils/restaurantCoupons';
import {
  createRestaurantCouponServer,
  toggleRestaurantCouponServer,
  validateCouponForCheckout,
} from '@/lib/couponStoreServer';

test('validateRestaurantCouponInput prevents duplicate codes within restaurant and enforces dates/limits', () => {
  const existing: Coupon[] = [
    {
      id: 'coup-r1',
      code: 'ROYAL15',
      name: '15% Off',
      description: 'Save 15%',
      type: 'percentage',
      value: 15,
      minimumOrder: 299,
      maximumDiscount: 150,
      usageLimit: 100,
      usedCount: 10,
      userLimit: 2,
      validFrom: '2026-12-01T00:00:00.000Z',
      validUntil: '2027-01-31T23:59:59.000Z',
      applicableRestaurants: ['rest-1'],
      isActive: true,
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const dupErr = validateRestaurantCouponInput(
    {
      code: 'royal15',
      name: 'Duplicate',
      description: 'Dup desc',
      type: 'percentage',
      value: 20,
      minimumOrder: 199,
      usageLimit: 50,
      userLimit: 1,
      validFrom: '2026-12-01T00:00:00.000Z',
      validUntil: '2027-01-31T23:59:59.000Z',
      isActive: true,
    },
    existing,
    'rest-1'
  );
  assert.ok(dupErr && dupErr.includes('already exists'));

  // Same code in another restaurant is permitted if it does not collide with global coupons
  const otherRestErr = validateRestaurantCouponInput(
    {
      code: 'ROYAL15',
      name: 'Other Rest Deal',
      description: 'Valid for rest-2',
      type: 'percentage',
      value: 20,
      minimumOrder: 199,
      usageLimit: 50,
      userLimit: 1,
      validFrom: '2026-12-01T00:00:00.000Z',
      validUntil: '2027-01-31T23:59:59.000Z',
      isActive: true,
    },
    existing,
    'rest-2'
  );
  assert.equal(otherRestErr, null);

  // Invalid date range & percentage > 99
  const badDateErr = validateRestaurantCouponInput(
    {
      code: 'BADDATE',
      name: 'Bad Dates',
      description: 'Expiry before start',
      type: 'fixed',
      value: 50,
      minimumOrder: 100,
      usageLimit: 10,
      userLimit: 2,
      validFrom: '2027-02-10T00:00:00.000Z',
      validUntil: '2027-02-01T23:59:59.000Z',
      isActive: true,
    },
    existing,
    'rest-1'
  );
  assert.ok(badDateErr && badDateErr.includes('Expiry date'));

  const badPctErr = validateRestaurantCouponInput(
    {
      code: 'PCT120',
      name: 'Over 100%',
      description: 'Invalid pct',
      type: 'percentage',
      value: 120,
      minimumOrder: 0,
      usageLimit: 10,
      userLimit: 1,
      validFrom: '2026-12-01T00:00:00.000Z',
      validUntil: '2027-01-01T23:59:59.000Z',
      isActive: true,
    },
    existing,
    'rest-1'
  );
  assert.ok(badPctErr && badPctErr.includes('1% and 99%'));
});

test('evaluateCouponStatus and calculateCouponDiscountAmount compute status, cap, and remaining usage', () => {
  const sample: Coupon = {
    id: 'coup-calc',
    code: 'SAVE25',
    name: '25% Off',
    description: 'Up to ₹200 off',
    type: 'percentage',
    value: 25,
    minimumOrder: 300,
    maximumDiscount: 200,
    usageLimit: 50,
    usedCount: 18,
    userLimit: 2,
    validFrom: '2026-12-10T00:00:00.000Z',
    validUntil: '2026-12-20T23:59:59.000Z',
    applicableRestaurants: ['rest-1'],
    isActive: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  };

  assert.equal(getRemainingCouponUsage(sample), 32);
  assert.equal(evaluateCouponStatus(sample, new Date('2026-12-05T12:00:00.000Z')), 'Upcoming');
  assert.equal(evaluateCouponStatus(sample, new Date('2026-12-15T12:00:00.000Z')), 'Active');
  assert.equal(evaluateCouponStatus(sample, new Date('2026-12-25T12:00:00.000Z')), 'Expired');
  assert.equal(evaluateCouponStatus({ ...sample, isActive: false }, new Date('2026-12-15T12:00:00.000Z')), 'Disabled');

  const belowMin = calculateCouponDiscountAmount(sample, 250, 0, new Date('2026-12-15T12:00:00.000Z'));
  assert.equal(belowMin.eligible, false);

  const capped = calculateCouponDiscountAmount(sample, 1200, 0, new Date('2026-12-15T12:00:00.000Z'));
  assert.equal(capped.eligible, true);
  assert.equal(capped.discount, 200);
});

test('couponStoreServer enforces restaurant ownership and restaurant eligibility on redemption', () => {
  const forbidden = createRestaurantCouponServer('user-customer-1', 'rest-1', {
    code: 'HACK50',
    name: 'Unauthorized',
    description: 'Should fail',
    type: 'fixed',
    value: 50,
    minimumOrder: 100,
    usageLimit: 10,
    userLimit: 1,
    validFrom: '2026-12-01T00:00:00.000Z',
    validUntil: '2027-02-01T23:59:59.000Z',
    isActive: true,
  });
  assert.equal(forbidden.ok, false);
  if (!forbidden.ok) assert.equal(forbidden.status, 403);

  const created = createRestaurantCouponServer('user-restaurant-1', 'rest-1', {
    code: 'REST1FLAT75',
    name: 'Flat 75',
    description: 'Save 75 on Spice Heritage',
    type: 'fixed',
    value: 75,
    minimumOrder: 300,
    usageLimit: 5,
    userLimit: 1,
    validFrom: '2026-12-01T00:00:00.000Z',
    validUntil: '2027-02-01T23:59:59.000Z',
    isActive: true,
  });
  assert.equal(created.ok, true);

  const wrongRest = validateCouponForCheckout({
    userId: 'user-customer-1',
    code: 'REST1FLAT75',
    subtotal: 500,
    restaurantId: 'rest-2',
    redeem: true,
  });
  assert.equal(wrongRest.ok, false);

  const validRedeem = validateCouponForCheckout({
    userId: 'user-customer-1',
    code: 'REST1FLAT75',
    subtotal: 500,
    restaurantId: 'rest-1',
    redeem: true,
  });
  assert.equal(validRedeem.ok, true);
  if (validRedeem.ok) assert.equal(validRedeem.discount, 75);

  // Per-user limit = 1 blocks second redemption
  const secondRedeem = validateCouponForCheckout({
    userId: 'user-customer-1',
    code: 'REST1FLAT75',
    subtotal: 500,
    restaurantId: 'rest-1',
    redeem: true,
  });
  assert.equal(secondRedeem.ok, false);

  if (created.ok) {
    const toggled = toggleRestaurantCouponServer('user-restaurant-1', 'rest-1', created.coupon.id);
    assert.equal(toggled.ok, true);
    if (toggled.ok) assert.equal(toggled.coupon.isActive, false);
  }
});
