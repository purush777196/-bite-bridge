import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAX_PRICE,
  DEFAULT_MIN_PRICE,
  matchesPriceRange,
  normalizePriceRange,
} from '@/lib/priceRangeFilter';

test('Price range filtering normalizes bounds and filters dishes accurately', () => {
  assert.deepEqual(normalizePriceRange(-20, 300), { min: 0, max: 300 });
  assert.deepEqual(normalizePriceRange(400, 250), { min: 400, max: 400 });

  assert.equal(matchesPriceRange(250, 200, 400), true);
  assert.equal(matchesPriceRange(199, 200, 400), false);
  assert.equal(matchesPriceRange(401, 200, 400), false);
  assert.equal(matchesPriceRange(300, DEFAULT_MIN_PRICE, DEFAULT_MAX_PRICE), true);
});
