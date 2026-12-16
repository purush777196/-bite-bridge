import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMinimumOrderRequirement,
  validateMinimumOrderConfig,
} from '@/utils/minimumOrder';
import {
  executeAtomicCheckout,
  updateServerRestaurantMinimumOrder,
} from '@/lib/orderStoreServer';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_ADDRESSES } from '@/mocks/users';

test('validateMinimumOrderConfig rejects negative amounts and accepts valid configs', () => {
  assert.ok(
    validateMinimumOrderConfig({
      minimumOrderEnabled: true,
      minimumOrder: -50,
      pickupMinimumOrder: 0,
    })
  );
  assert.ok(
    validateMinimumOrderConfig({
      minimumOrderEnabled: true,
      minimumOrder: 200,
      pickupMinimumOrder: -10,
    })
  );
  assert.equal(
    validateMinimumOrderConfig({
      minimumOrderEnabled: true,
      minimumOrder: 249,
      pickupMinimumOrder: 99,
    }),
    null
  );
});

test('evaluateMinimumOrderRequirement checks food subtotal before discounts, taxes, and delivery charges', () => {
  const rest = {
    name: 'Spice Heritage Kitchen',
    minimumOrderEnabled: true,
    minimumOrder: 300,
    pickupMinimumOrder: 120,
  };

  const belowDelivery = evaluateMinimumOrderRequirement({
    restaurant: rest,
    foodSubtotalBeforeExtras: 240,
    orderType: 'delivery',
  });
  assert.equal(belowDelivery.met, false);
  assert.equal(belowDelivery.remainingAmount, 60);
  assert.ok(belowDelivery.message && belowDelivery.message.includes('Add ₹60 more'));

  const metPickup = evaluateMinimumOrderRequirement({
    restaurant: rest,
    foodSubtotalBeforeExtras: 150,
    orderType: 'pickup',
  });
  assert.equal(metPickup.met, true);
  assert.equal(metPickup.remainingAmount, 0);

  const disabledEval = evaluateMinimumOrderRequirement({
    restaurant: { ...rest, minimumOrderEnabled: false },
    foodSubtotalBeforeExtras: 50,
    orderType: 'delivery',
  });
  assert.equal(disabledEval.met, true);
  assert.equal(disabledEval.remainingAmount, 0);
});

test('orderStoreServer enforces restaurant ownership on config updates and minimum order at checkout', () => {
  const customerAddr = MOCK_ADDRESSES.find((a) => a.userId === 'user-customer-1');
  const availableFood = MOCK_FOOD_ITEMS.find(
    (f) => f.restaurantId === 'rest-1' && f.isAvailable
  );
  assert.ok(customerAddr && availableFood);

  const unauthorized = updateServerRestaurantMinimumOrder('user-customer-1', 'rest-1', {
    minimumOrderEnabled: true,
    minimumOrder: 500,
    pickupMinimumOrder: 100,
  });
  assert.equal(unauthorized.ok, false);
  if (!unauthorized.ok) assert.equal(unauthorized.status, 403);

  const updated = updateServerRestaurantMinimumOrder('user-restaurant-1', 'rest-1', {
    minimumOrderEnabled: true,
    minimumOrder: availableFood.price + 100,
    pickupMinimumOrder: 50,
  });
  assert.equal(updated.ok, true);

  const requiredCusts = (availableFood.customizations ?? [])
    .filter((c) => c.required && c.options.length > 0)
    .map((c) => ({ customizationId: c.id, optionIds: [c.options[0].id] }));

  const blockedCheckout = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-min-order-fail',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    orderType: 'delivery',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.equal(blockedCheckout.ok, false);
  if (!blockedCheckout.ok) {
    assert.equal(blockedCheckout.status, 400);
    assert.ok(blockedCheckout.error.includes('Add ₹'));
  }

  const pickupAllowed = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-min-order-pickup-ok',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    orderType: 'pickup',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.equal(pickupAllowed.ok, true);

  // Restore original rest-1 minimum order for isolation
  updateServerRestaurantMinimumOrder('user-restaurant-1', 'rest-1', {
    minimumOrderEnabled: true,
    minimumOrder: 199,
    pickupMinimumOrder: 0,
  });
});
