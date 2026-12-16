import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDietaryPreferences,
  matchesDietaryPreferences,
  saveDietaryPreferences,
} from '@/lib/dietaryPreferences';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';

test('Dietary preferences persist per customer and filter strictly by restaurant-declared labels', () => {
  saveDietaryPreferences('user-d1', ['veg', 'high_protein']);
  assert.deepEqual(getDietaryPreferences('user-d1'), ['veg', 'high_protein']);

  const nonVeg = { ...MOCK_FOOD_ITEMS[0], isVeg: false, tags: ['High Protein'] };
  const vegHighProtein = { ...MOCK_FOOD_ITEMS[0], isVeg: true, tags: ['High Protein', 'Pure Veg'], calories: 420 };
  const vegPlain = { ...MOCK_FOOD_ITEMS[0], isVeg: true, tags: ['Classic'], calories: 620 };

  assert.equal(matchesDietaryPreferences(nonVeg, ['veg']), false);
  assert.equal(matchesDietaryPreferences(vegHighProtein, ['veg', 'high_protein']), true);
  assert.equal(matchesDietaryPreferences(vegPlain, ['high_protein']), false);
  assert.equal(matchesDietaryPreferences(vegHighProtein, ['low_calorie']), true);
  assert.equal(matchesDietaryPreferences(vegPlain, ['low_calorie']), false);
});
