import test from 'node:test';
import assert from 'node:assert/strict';
import { rankTrendingFood } from '@/lib/trendingFood';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_ORDERS } from '@/mocks/operations';

test('rankTrendingFood ranks available dishes strictly by delivered-order quantities and handles empty state', () => {
  const baseFood = MOCK_FOOD_ITEMS[0];
  const secondFood = MOCK_FOOD_ITEMS[1];
  const unavailableFood = { ...MOCK_FOOD_ITEMS[2], isAvailable: false };

  const sampleOrders = [
    {
      ...MOCK_ORDERS[0],
      id: 'ord-t1',
      status: 'delivered' as const,
      items: [
        { id: 'i1', foodItemId: secondFood.id, foodItem: secondFood, quantity: 4, customizations: [], price: secondFood.price },
        { id: 'i2', foodItemId: unavailableFood.id, foodItem: unavailableFood, quantity: 9, customizations: [], price: unavailableFood.price },
      ],
    },
    {
      ...MOCK_ORDERS[0],
      id: 'ord-t2',
      status: 'cancelled' as const,
      items: [
        { id: 'i3', foodItemId: baseFood.id, foodItem: baseFood, quantity: 20, customizations: [], price: baseFood.price },
      ],
    },
    {
      ...MOCK_ORDERS[0],
      id: 'ord-t3',
      status: 'delivered' as const,
      items: [
        { id: 'i4', foodItemId: baseFood.id, foodItem: baseFood, quantity: 2, customizations: [], price: baseFood.price },
      ],
    },
  ];

  const ranked = rankTrendingFood(
    [{ ...baseFood, isAvailable: true }, { ...secondFood, isAvailable: true }, unavailableFood],
    sampleOrders
  );

  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].item.id, secondFood.id);
  assert.equal(ranked[0].completedQuantity, 4);
  assert.equal(ranked[1].item.id, baseFood.id);
  assert.equal(ranked[1].completedQuantity, 2);

  assert.deepEqual(rankTrendingFood([baseFood], []), []);
});
