import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearRecentlyViewed,
  getRecentlyViewedIds,
  MAX_RECENTLY_VIEWED,
  recordRecentlyViewed,
} from '@/lib/recentlyViewed';

test('Recently viewed maintains bounded deduplicated history and supports single/full clear', () => {
  const userId = 'user-rv-1';
  clearRecentlyViewed(userId);

  for (let i = 1; i <= MAX_RECENTLY_VIEWED + 3; i++) {
    recordRecentlyViewed(userId, `food-${i}`);
  }

  const list = getRecentlyViewedIds(userId);
  assert.equal(list.length, MAX_RECENTLY_VIEWED);
  assert.equal(list[0], `food-${MAX_RECENTLY_VIEWED + 3}`);

  // Re-viewing moves item to front without duplicate
  recordRecentlyViewed(userId, `food-${MAX_RECENTLY_VIEWED}`);
  assert.equal(getRecentlyViewedIds(userId)[0], `food-${MAX_RECENTLY_VIEWED}`);
  assert.equal(getRecentlyViewedIds(userId).length, MAX_RECENTLY_VIEWED);

  clearRecentlyViewed(userId, `food-${MAX_RECENTLY_VIEWED}`);
  assert.equal(getRecentlyViewedIds(userId).includes(`food-${MAX_RECENTLY_VIEWED}`), false);

  clearRecentlyViewed(userId);
  assert.deepEqual(getRecentlyViewedIds(userId), []);
});
