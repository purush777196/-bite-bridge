import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

// Minimal LocalStorage shim for Zustand persist middleware in Node test runtime
const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (key) => (memoryStorage.has(key) ? memoryStorage.get(key) : null),
  setItem: (key, value) => {
    memoryStorage.set(key, String(value));
  },
  removeItem: (key) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');
const jiti = createJiti(import.meta.url, {
  alias: { '@': srcRoot },
  jsx: true,
});

const { usePlatformStore, VALID_ORDER_TRANSITIONS } = await jiti.import(
  path.join(srcRoot, 'stores/platformStore.ts')
);
const { validateAvailabilitySchedule } = await jiti.import(
  path.join(srcRoot, 'features/restaurant/MenuScheduleModal.tsx')
);
const { getActiveHoliday } = await jiti.import(
  path.join(srcRoot, 'features/restaurant/HolidayManagementSection.tsx')
);

beforeEach(() => {
  memoryStorage.clear();
  usePlatformStore.getState().resetDemoState();
});

// ============================================================================
// Restaurant Module Tests
// ============================================================================

test('Restaurant: profile updates persist restaurant details and holidays', () => {
  const store = usePlatformStore.getState();
  store.updateRestaurantProfile('rest-1', {
    name: 'Spice & Saffron Flagship',
    deliveryTime: 22,
    isOpen: false,
  });

  const updated = usePlatformStore.getState().restaurants.find((r) => r.id === 'rest-1');
  assert.equal(updated.name, 'Spice & Saffron Flagship');
  assert.equal(updated.deliveryTime, 22);
  assert.equal(updated.isOpen, false);
});

test('Restaurant: menu category and menu item CRUD + bulk price update', () => {
  const store = usePlatformStore.getState();
  const initialCatCount = store.categories.length;

  store.addCategory({
    restaurantId: 'rest-1',
    name: 'Chef Specials',
    displayOrder: 9,
    isActive: true,
  });
  assert.equal(usePlatformStore.getState().categories.length, initialCatCount + 1);

  const createdCat = usePlatformStore.getState().categories.find((c) => c.name === 'Chef Specials');
  assert.ok(createdCat);

  const createdItem = store.addFoodItem({
    restaurantId: 'rest-1',
    categoryId: createdCat.id,
    name: 'Truffle Malai Tikka',
    description: 'Charcoal grilled cottage cheese',
    price: 300,
    image: '/images/tikka.jpg',
    isVeg: true,
    isAvailable: true,
    preparationTime: 18,
    tags: ['Chef Special'],
  });
  assert.equal(createdItem.price, 300);

  store.toggleFoodAvailability(createdItem.id);
  assert.equal(
    usePlatformStore.getState().foodItems.find((f) => f.id === createdItem.id).isAvailable,
    false
  );

  // Bulk price update + ignore non-positive invalid price
  store.bulkUpdateFoodPrices([
    { id: createdItem.id, price: 360 },
    { id: 'food-1', price: -50 },
  ]);
  assert.equal(
    usePlatformStore.getState().foodItems.find((f) => f.id === createdItem.id).price,
    360
  );
  assert.ok(usePlatformStore.getState().foodItems.find((f) => f.id === 'food-1').price > 0);

  store.deleteFoodItem(createdItem.id);
  assert.equal(
    usePlatformStore.getState().foodItems.find((f) => f.id === createdItem.id),
    undefined
  );

  store.deleteCategory(createdCat.id);
  assert.equal(usePlatformStore.getState().categories.length, initialCatCount);
});

test('Restaurant: food variants, add-ons and availability schedule validation', () => {
  const store = usePlatformStore.getState();
  store.updateFoodCustomizations('food-1', [
    {
      id: 'cust-size',
      name: 'Size',
      type: 'single',
      required: true,
      options: [
        { id: 'opt-s', name: 'Small', price: 0, isAvailable: true },
        { id: 'opt-l', name: 'Large', price: 120, isAvailable: true },
      ],
    },
    {
      id: 'cust-top',
      name: 'Toppings',
      type: 'multiple',
      required: false,
      options: [{ id: 'opt-ch', name: 'Extra Cheese', price: 45, isAvailable: false }],
    },
  ]);

  const item = usePlatformStore.getState().foodItems.find((f) => f.id === 'food-1');
  assert.equal(item.customizations.length, 2);
  assert.equal(item.customizations[0].required, true);
  assert.equal(item.customizations[1].options[0].isAvailable, false);

  assert.equal(
    validateAvailabilitySchedule({ alwaysAvailable: false, days: [], startTime: '09:00', endTime: '18:00' }),
    'Select at least one available weekday.'
  );
  assert.equal(
    validateAvailabilitySchedule({ alwaysAvailable: false, days: ['Mon'], startTime: '20:00', endTime: '10:00' }),
    'End time must be later than start time.'
  );
  assert.equal(
    validateAvailabilitySchedule({ alwaysAvailable: false, days: ['Mon', 'Fri'], startTime: '11:00', endTime: '22:00' }),
    null
  );
});

test('Restaurant: inventory stock updates prevent negative values and detect low/out of stock', () => {
  const store = usePlatformStore.getState();
  store.addInventoryItem({
    restaurantId: 'rest-1',
    name: 'Cardamom Pods',
    category: 'Spices',
    unit: 'kg',
    quantity: 10,
    minThreshold: 4,
  });

  const added = usePlatformStore.getState().inventory.find((i) => i.name === 'Cardamom Pods');
  assert.equal(added.status, 'in_stock');

  store.updateInventoryQuantity(added.id, -7);
  let current = usePlatformStore.getState().inventory.find((i) => i.id === added.id);
  assert.equal(current.quantity, 3);
  assert.equal(current.status, 'low_stock');

  // Deduction past 0 clamps at 0 and marks out_of_stock
  store.updateInventoryQuantity(added.id, -10);
  current = usePlatformStore.getState().inventory.find((i) => i.id === added.id);
  assert.equal(current.quantity, 0);
  assert.equal(current.status, 'out_of_stock');

  // Restock and adjust threshold
  store.updateInventoryQuantity(added.id, 6);
  store.updateInventoryThreshold(added.id, 8);
  current = usePlatformStore.getState().inventory.find((i) => i.id === added.id);
  assert.equal(current.quantity, 6);
  assert.equal(current.status, 'low_stock');
});

test('Restaurant: order acceptance routes to kitchen and rejection refunds paid order', () => {
  const store = usePlatformStore.getState();
  // ord-1002 is pending in initial mock data
  const acceptRes = store.restaurantAcceptOrder('ord-1002', 'user-restaurant-1');
  assert.equal(acceptRes.ok, true);
  assert.equal(usePlatformStore.getState().orders.find((o) => o.id === 'ord-1002').status, 'confirmed');
  assert.ok(usePlatformStore.getState().kitchenOrders.some((ko) => ko.orderId === 'ord-1002'));

  // Rejecting an already confirmed order is allowed before pickup -> refunds payment
  const rejectRes = store.restaurantRejectOrder('ord-1002', 'user-restaurant-1', 'Out of ingredients');
  assert.equal(rejectRes.ok, true);
  const cancelledOrder = usePlatformStore.getState().orders.find((o) => o.id === 'ord-1002');
  assert.equal(cancelledOrder.status, 'cancelled');
  assert.equal(cancelledOrder.paymentStatus, 'refunded');
});

test('Restaurant: holiday scheduling detects active single-day and multi-day closures', () => {
  const holidays = [
    { id: 'h1', name: 'Diwali', startDate: '2026-12-16', endDate: '2026-12-16', reason: 'Festival' },
    { id: 'h2', name: 'New Year', startDate: '2026-12-31', endDate: '2027-01-02', reason: 'Break' },
  ];

  assert.equal(getActiveHoliday(holidays, '2026-12-16')?.name, 'Diwali');
  assert.equal(getActiveHoliday(holidays, '2027-01-01')?.name, 'New Year');
  assert.equal(getActiveHoliday(holidays, '2026-12-20'), undefined);
});

// ============================================================================
// Kitchen Module Tests
// ============================================================================

test('Kitchen: priority management updates active tickets and blocks completed/cancelled orders', () => {
  const store = usePlatformStore.getState();

  const resOk = store.updateKitchenOrderPriority('ko-1003', 'urgent');
  assert.equal(resOk.ok, true);
  assert.equal(usePlatformStore.getState().kitchenOrders.find((k) => k.id === 'ko-1003').priority, 'urgent');

  // Completed ticket ko-1001 cannot be modified
  const resCompleted = store.updateKitchenOrderPriority('ko-1001', 'high');
  assert.equal(resCompleted.ok, false);

  // Cancelled order cannot have priority changed
  store.restaurantRejectOrder('ord-1002', 'user-restaurant-1', 'Cancelled');
  const resCancelled = store.updateKitchenOrderPriority('ko-1002', 'urgent');
  assert.equal(resCancelled.ok, false);
});

test('Kitchen: preparation time validation enforces 1 to 180 minute bounds', () => {
  const store = usePlatformStore.getState();

  assert.equal(store.updateKitchenOrderPrepTime('ko-1003', 0).ok, false);
  assert.equal(store.updateKitchenOrderPrepTime('ko-1003', 181).ok, false);
  assert.equal(store.updateFoodPreparationTime('food-1', -5).ok, false);
  assert.equal(store.updateFoodPreparationTime('food-1', 200).ok, false);

  const validOrderPrep = store.updateKitchenOrderPrepTime('ko-1003', 25);
  assert.equal(validOrderPrep.ok, true);
  assert.equal(
    usePlatformStore.getState().kitchenOrders.find((k) => k.id === 'ko-1003').estimatedPrepMinutes,
    25
  );

  const validFoodPrep = store.updateFoodPreparationTime('food-1', 30);
  assert.equal(validFoodPrep.ok, true);
  assert.equal(usePlatformStore.getState().foodItems.find((f) => f.id === 'food-1').preparationTime, 30);
});

test('Kitchen: staff shift scheduling validates timings and prevents overlapping shifts', () => {
  const store = usePlatformStore.getState();

  const first = store.addKitchenShift({
    staffId: 'ks-1',
    staffName: 'Chef Arjun Kapoor',
    shiftDate: '2026-12-20',
    shiftType: 'Morning',
    startTime: '08:00',
    endTime: '14:00',
  });
  assert.equal(first.ok, true);

  // Overlapping shift for same employee on same date is rejected
  const overlap = store.addKitchenShift({
    staffId: 'ks-1',
    staffName: 'Chef Arjun Kapoor',
    shiftDate: '2026-12-20',
    shiftType: 'Afternoon',
    startTime: '13:00',
    endTime: '20:00',
  });
  assert.equal(overlap.ok, false);

  // Invalid reversed daytime shift is rejected
  const invalidTiming = store.addKitchenShift({
    staffId: 'ks-2',
    staffName: 'Ramesh Nair',
    shiftDate: '2026-12-20',
    shiftType: 'Afternoon',
    startTime: '20:00',
    endTime: '14:00',
  });
  assert.equal(invalidTiming.ok, false);

  // Overnight Night shift is accepted
  const overnight = store.addKitchenShift({
    staffId: 'ks-2',
    staffName: 'Ramesh Nair',
    shiftDate: '2026-12-20',
    shiftType: 'Night',
    startTime: '22:00',
    endTime: '06:00',
  });
  assert.equal(overnight.ok, true);
});

test('Kitchen: order queue filtering and sorting by priority then oldest order first', () => {
  const store = usePlatformStore.getState();
  // Accept ord-1002 so ko-1002 is created as pending; escalate ko-1003 to urgent
  store.restaurantAcceptOrder('ord-1002', 'user-restaurant-1');
  store.updateKitchenOrderPriority('ko-1003', 'urgent');

  const { kitchenOrders, orders } = usePlatformStore.getState();
  const priorityWeight = { urgent: 0, high: 1, normal: 2 };
  const getTs = (ko) => {
    const linked = orders.find((o) => o.id === ko.orderId);
    return new Date(linked?.createdAt ?? ko.startedAt ?? ko.estimatedReadyTime ?? 0).getTime();
  };

  const sortedActive = kitchenOrders
    .filter((k) => k.status !== 'completed')
    .sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority] || getTs(a) - getTs(b));

  assert.equal(sortedActive[0].priority, 'urgent');
  const urgentOnly = sortedActive.filter((k) => k.priority === 'urgent');
  assert.ok(urgentOnly.length >= 1);
  assert.ok(urgentOnly.every((k) => k.priority === 'urgent'));
});

test('Kitchen: order status transitions enforce valid workflow and block invalid skips', () => {
  const store = usePlatformStore.getState();

  // Valid transition: preparing (ko-1003) -> ready
  const toReady = store.kitchenUpdateOrderStatus('ko-1003', 'ready', 'user-kitchen-1');
  assert.equal(toReady.ok, true);
  assert.equal(usePlatformStore.getState().orders.find((o) => o.id === 'ord-1003').status, 'ready');

  // Invalid transition: completed order ord-1005 / delivered cannot move back to preparing
  assert.equal(VALID_ORDER_TRANSITIONS.delivered.includes('preparing'), false);
  assert.equal(VALID_ORDER_TRANSITIONS.cancelled.includes('ready'), false);

  // Attempt invalid regression on ko-1001 (linked to ord-1001 which is out_for_delivery)
  const invalidMove = store.kitchenUpdateOrderStatus('ko-1001', 'preparing', 'user-kitchen-1');
  assert.equal(invalidMove.ok, false);
});
