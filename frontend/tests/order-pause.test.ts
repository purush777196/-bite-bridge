import test from 'node:test';
import assert from 'node:assert/strict';
import type { Order, Restaurant } from '@/types';
import {
  buildOrderPauseRecord,
  canRestaurantAcceptOrders,
  evaluateOrderPauseStatus,
  validatePauseInput,
} from '@/utils/orderPause';
import {
  acceptServerOrderWithCapacity,
  executeAtomicCheckout,
  pauseServerRestaurantOrders,
  resumeServerRestaurantOrders,
  updateServerRestaurantDailyCapacity,
} from '@/lib/orderStoreServer';
import { MOCK_FOOD_ITEMS, MOCK_RESTAURANTS } from '@/mocks/catalog';
import { MOCK_ADDRESSES } from '@/mocks/users';

test('validatePauseInput and evaluateOrderPauseStatus handle durations, manual pause, and expiry countdown', () => {
  assert.equal(validatePauseInput({ durationMinutes: 15, reason: 'Kitchen Overload' }), null);
  assert.equal(validatePauseInput({ durationMinutes: 120, reason: 'Staff Shortage' }), null);
  assert.equal(validatePauseInput({ durationMinutes: null, reason: 'Ingredient Shortage' }), null);
  assert.ok(validatePauseInput({ durationMinutes: 45 as 30, reason: 'Other' }));

  const startedAt = new Date('2026-12-16T11:00:00.000Z');
  const record = buildOrderPauseRecord(
    { durationMinutes: 30, reason: 'Kitchen Overload' },
    startedAt
  );
  const rest: Pick<Restaurant, 'orderPause'> = { orderPause: record };

  const activeEval = evaluateOrderPauseStatus(rest, new Date('2026-12-16T11:10:00.000Z'));
  assert.equal(activeEval.isPaused, true);
  assert.equal(activeEval.expired, false);
  assert.equal(activeEval.statusLabel, 'Temporarily Paused');
  assert.equal(activeEval.countdownLabel, '20:00');

  const expiredEval = evaluateOrderPauseStatus(rest, new Date('2026-12-16T11:30:01.000Z'));
  assert.equal(expiredEval.isPaused, false);
  assert.equal(expiredEval.expired, true);
  assert.equal(expiredEval.statusLabel, 'Accepting Orders');

  const manualRecord = buildOrderPauseRecord(
    { durationMinutes: null, reason: 'Staff Shortage' },
    startedAt
  );
  const manualEval = evaluateOrderPauseStatus(
    { orderPause: manualRecord },
    new Date('2026-12-16T20:00:00.000Z')
  );
  assert.equal(manualEval.isPaused, true);
  assert.equal(manualEval.expiresAt, null);
  assert.equal(manualEval.statusLabel, 'Temporarily Paused');
});

test('canRestaurantAcceptOrders enforces operating hours and daily capacity after pause expiry', () => {
  const baseRest = MOCK_RESTAURANTS[0];
  const midday = new Date(2026, 11, 16, 12, 0);
  const lateNight = new Date(2026, 11, 16, 23, 45); // After expiresAt AND outside DEFAULT_HOURS 10:00-23:00

  const expiredPause = buildOrderPauseRecord(
    { durationMinutes: 15, reason: 'Kitchen Overload' },
    new Date(midday.getTime() - 20 * 60000)
  );

  // Within operating hours & under capacity => allowed after expiry
  const openAllowed = canRestaurantAcceptOrders(
    { ...baseRest, orderPause: expiredPause, dailyOrderLimitEnabled: false },
    [] as Order[],
    midday
  );
  assert.equal(openAllowed.allowed, true);

  // Expired pause but outside operating hours => still blocked
  const closedHours = canRestaurantAcceptOrders(
    { ...baseRest, orderPause: expiredPause, dailyOrderLimitEnabled: false },
    [] as Order[],
    lateNight
  );
  assert.equal(closedHours.allowed, false);
  assert.ok(closedHours.reason && closedHours.reason.includes('operating hours'));
});

test('orderStoreServer enforces ownership, blocks new orders while paused, and auto-resumes on expiry', () => {
  const customerAddr = MOCK_ADDRESSES.find((a) => a.userId === 'user-customer-1');
  const availableFood = MOCK_FOOD_ITEMS.find(
    (f) => f.restaurantId === 'rest-1' && f.isAvailable
  );
  assert.ok(customerAddr && availableFood);

  const requiredCusts = (availableFood.customizations ?? [])
    .filter((c) => c.required && c.options.length > 0)
    .map((c) => ({ customizationId: c.id, optionIds: [c.options[0].id] }));

  // Create a pending order BEFORE pausing
  updateServerRestaurantDailyCapacity('user-restaurant-1', 'rest-1', {
    dailyOrderLimitEnabled: false,
    maxDailyOrders: 50,
  });
  const preOrder = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-pause-pre-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.equal(preOrder.ok, true);

  const forbidden = pauseServerRestaurantOrders('user-customer-1', 'rest-1', {
    durationMinutes: 30,
    reason: 'Kitchen Overload',
  });
  assert.equal(forbidden.ok, false);
  if (!forbidden.ok) assert.equal(forbidden.status, 403);

  const paused = pauseServerRestaurantOrders('user-restaurant-1', 'rest-1', {
    durationMinutes: 60,
    reason: 'Ingredient Shortage',
  });
  assert.equal(paused.ok, true);

  // New checkout blocked while paused
  const blockedCheckout = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-pause-blocked-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.equal(blockedCheckout.ok, false);
  if (!blockedCheckout.ok) assert.equal(blockedCheckout.status, 409);

  // Accepting pending order is blocked while paused
  if (preOrder.ok) {
    const blockedAccept = acceptServerOrderWithCapacity(
      'user-restaurant-1',
      preOrder.order.id,
      new Date()
    );
    assert.equal(blockedAccept.ok, false);
    if (!blockedAccept.ok) assert.equal(blockedAccept.status, 409);

    // Accepting automatically succeeds once pause expiry time passes
    const futureAfterExpiry = new Date(Date.now() + 65 * 60000);
    const allowedAfterExpiry = acceptServerOrderWithCapacity(
      'user-restaurant-1',
      preOrder.order.id,
      futureAfterExpiry
    );
    assert.equal(allowedAfterExpiry.ok, true);
  }

  // Cleanup pause
  resumeServerRestaurantOrders('user-restaurant-1', 'rest-1');
});
