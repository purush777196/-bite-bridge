import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllergenDisclosure, matchesAllergenExclusion } from '@/lib/allergenFilters';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';

test('Allergen filters exclude declared allergens and disclose unknown items without guaranteeing safety', () => {
  const withDairyNuts = { ...MOCK_FOOD_ITEMS[0], allergens: ['Dairy', 'Nuts'] };
  const unknownItem = { ...MOCK_FOOD_ITEMS[0], allergens: undefined };
  const emptyListItem = { ...MOCK_FOOD_ITEMS[0], allergens: [] };

  assert.deepEqual(getAllergenDisclosure(withDairyNuts), { status: 'declared', allergens: ['Dairy', 'Nuts'] });
  assert.deepEqual(getAllergenDisclosure(unknownItem), { status: 'unknown', allergens: [] });
  assert.deepEqual(getAllergenDisclosure(emptyListItem), { status: 'unknown', allergens: [] });

  assert.equal(matchesAllergenExclusion(withDairyNuts, ['nuts']), false);
  assert.equal(matchesAllergenExclusion(withDairyNuts, ['Gluten']), true);
  assert.equal(matchesAllergenExclusion(unknownItem, ['Dairy'], false), true);
  assert.equal(matchesAllergenExclusion(unknownItem, ['Dairy'], true), false);
});
