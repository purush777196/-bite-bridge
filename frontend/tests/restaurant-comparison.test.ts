import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRestaurantComparisons } from '@/lib/restaurantComparison';
import { MOCK_FOOD_ITEMS, MOCK_RESTAURANTS } from '@/mocks/catalog';

test('buildRestaurantComparisons computes menu price stats, ratings, and delivery estimates accurately', () => {
  const r1 = MOCK_RESTAURANTS[0];
  const r2 = { ...MOCK_RESTAURANTS[1], deliveryTime: 0 };

  const rows = buildRestaurantComparisons([r1, r2], MOCK_FOOD_ITEMS, [r1.id, r2.id, r1.id]);
  assert.equal(rows.length, 2);

  const row1 = rows[0];
  const r1AvailablePrices = MOCK_FOOD_ITEMS.filter((f) => f.restaurantId === r1.id && f.isAvailable).map((f) => f.price);
  assert.equal(row1.rating, r1.rating);
  assert.equal(row1.deliveryMinutes, r1.deliveryTime);
  assert.equal(row1.minDishPrice, Math.min(...r1AvailablePrices));
  assert.equal(row1.maxDishPrice, Math.max(...r1AvailablePrices));

  const row2 = rows[1];
  assert.equal(row2.deliveryMinutes, null);
});
