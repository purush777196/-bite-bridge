import test from 'node:test';
import assert from 'node:assert/strict';
import type { Order } from '@/types';
import {
  evaluateDailyOrderCapacity,
  toLocalDateKey,
  validateDailyCapacityConfig,
} from '@/utils/dailyOrderCapacity';
import {
  acceptServerOrderWithCapacity,
  executeAtomicCheckout,
  updateServerRestaurantDailyCapacity,
} from '@/lib/orderStoreServer';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_ADDRESSES } from '@/mocks/users';

function makeOrder(
  id: string,
  restaurantId: string,
  status: Order['status'],
  timestamp: Date
): Order {
  const iso = timestamp.toISOString();
  return {
    id,
    orderNumber: `BB-${id}`,
    customerId: 'user-customer-1',
    restaurantId,
    items: [],
    status,
    statusHistory: [
      { status: 'pending', timestamp: iso, updatedBy: 'user-customer-1' },
      ...(status !== 'pending'
        ? [{ status: 'confirmed' as const, timestamp: iso, updatedBy: 'user-restaurant-1' }]
        : []),
    ],
    subtotal: 400,
    deliveryFee: 30,
    tax: 20,
    discount: 0,
    total: 450,
    paymentStatus: 'paid',
    paymentMethod: 'upi',
    address: MOCK_ADDRESSES[0],
    createdAt: iso,
    updatedAt: iso,
  };
}

test('validateDailyCapacityConfig rejects non-positive or non-integer limits', () => {
  assert.ok(validateDailyCapacityConfig({ dailyOrderLimitEnabled: true, maxDailyOrders: 0 }));
  assert.ok(validateDailyCapacityConfig({ dailyOrderLimitEnabled: true, maxDailyOrders: -5 }));
  assert.ok(validateDailyCapacityConfig({ dailyOrderLimitEnabled: true, maxDailyOrders: 12.5 }));
  assert.equal(validateDailyCapacityConfig({ dailyOrderLimitEnabled: true, maxDailyOrders: 25 }), null);
});

test('evaluateDailyOrderCapacity resets on local date, excludes rejected/cancelled, and flags 80% & exhaustion', () => {
  const todayNoon = new Date(2026, 11, 16, 12, 0);
  const yesterdayNoon = new Date(2026, 11, 15, 12, 0);

  const orders: Order[] = [
    makeOrder('1', 'rest-1', 'confirmed', todayNoon),
    makeOrder('2', 'rest-1', 'preparing', todayNoon),
    makeOrder('3', 'rest-1', 'delivered', todayNoon),
    makeOrder('4', 'rest-1', 'ready', todayNoon),
    makeOrder('5', 'rest-1', 'pending', todayNoon), // pending excluded
    makeOrder('6', 'rest-1', 'cancelled', todayNoon), // rejected/cancelled excluded
    makeOrder('7', 'rest-1', 'refunded', todayNoon), // refunded excluded
    makeOrder('8', 'rest-1', 'delivered', yesterdayNoon), // yesterday excluded
  ];

  // 4 accepted today out of 5 => 80% warning, 1 remaining
  const warnEval = evaluateDailyOrderCapacity(
    { id: 'rest-1', dailyOrderLimitEnabled: true, maxDailyOrders: 5 },
    orders,
    todayNoon
  );
  assert.equal(warnEval.localDateKey, toLocalDateKey(todayNoon));
  assert.equal(warnEval.acceptedTodayCount, 4);
  assert.equal(warnEval.remainingCapacity, 1);
  assert.equal(warnEval.utilizationPercent, 80);
  assert.equal(warnEval.isWarning80, true);
  assert.equal(warnEval.capacityReached, false);

  // Lowering limit to 3 preserves existing 4 accepted orders & marks capacity reached
  const exhaustedEval = evaluateDailyOrderCapacity(
    { id: 'rest-1', dailyOrderLimitEnabled: true, maxDailyOrders: 3 },
    orders,
    todayNoon
  );
  assert.equal(exhaustedEval.acceptedTodayCount, 4);
  assert.equal(exhaustedEval.remainingCapacity, 0);
  assert.equal(exhaustedEval.capacityReached, true);
  assert.equal(exhaustedEval.badgeLabel, 'Capacity Reached');
});

test('orderStoreServer enforces restaurant ownership and atomic capacity limits across concurrent accepts', async () => {
  const customerAddr = MOCK_ADDRESSES.find((a) => a.userId === 'user-customer-1');
  const availableFood = MOCK_FOOD_ITEMS.find(
    (f) => f.restaurantId === 'rest-1' && f.isAvailable
  );
  assert.ok(customerAddr && availableFood);

  const forbidden = updateServerRestaurantDailyCapacity('user-customer-1', 'rest-1', {
    dailyOrderLimitEnabled: true,
    maxDailyOrders: 10,
  });
  assert.equal(forbidden.ok, false);
  if (!forbidden.ok) assert.equal(forbidden.status, 403);

  // Enable generous limit first to place 2 pending orders today
  updateServerRestaurantDailyCapacity('user-restaurant-1', 'rest-1', {
    dailyOrderLimitEnabled: true,
    maxDailyOrders: 50,
  });

  const requiredCusts = (availableFood.customizations ?? [])
    .filter((c) => c.required && c.options.length > 0)
    .map((c) => ({ customizationId: c.id, optionIds: [c.options[0].id] }));

  const o1 = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-cap-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  const o2 = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-cap-2',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.ok(o1.ok && o2.ok);

  // Set limit so only 1 more order can be accepted today (current accepted today + 1)
  const capStatusBefore = evaluateDailyOrderCapacity(
    { id: 'rest-1', dailyOrderLimitEnabled: true, maxDailyOrders: 50 },
    []
  );
  assert.ok(capStatusBefore.maxDailyOrders === 50);

  // Use baseline via a quick probe with cap=1 above current accepted orders:
  // Trigger concurrent accepts on o1 & o2 after tightening limit
  if (o1.ok && o2.ok) {
    // Find current accepted count by setting limit = 1..50 isn't needed if we accept o1 when limit allows 1 more:
    // Tightening limit to current accepted count + 1 ensures exactly ONE succeeds!
    const { getServerRestaurantDailyCapacity } = await import('@/lib/orderStoreServer');
    const now = new Date();
    const snap = getServerRestaurantDailyCapacity('rest-1', now);
    assert.ok(snap.ok);
    const targetMax = snap.status.acceptedTodayCount + 1;
    updateServerRestaurantDailyCapacity('user-restaurant-1', 'rest-1', {
      dailyOrderLimitEnabled: true,
      maxDailyOrders: targetMax,
    });

    const results = await Promise.all([
      Promise.resolve(acceptServerOrderWithCapacity('user-restaurant-1', o1.order.id, now)),
      Promise.resolve(acceptServerOrderWithCapacity('user-restaurant-1', o2.order.id, now)),
    ]);
    const succeeded = results.filter((r) => r.ok);
    const rejected = results.filter((r) => !r.ok);
    assert.equal(succeeded.length, 1);
    assert.equal(rejected.length, 1);
    if (!rejected[0].ok) assert.equal(rejected[0].status, 409);
  }

  // Restore default disabled state for test isolation
  updateServerRestaurantDailyCapacity('user-restaurant-1', 'rest-1', {
    dailyOrderLimitEnabled: false,
    maxDailyOrders: 50,
  });
});
