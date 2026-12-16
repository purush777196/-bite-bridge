import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearRecentSearches,
  getRecentSearches,
  saveRecentSearch,
} from '@/lib/recentSearchStoreServer';

test('Recent searches save deduplicated terms per customer and clear cleanly', () => {
  clearRecentSearches('user-1');
  clearRecentSearches('user-2');

  saveRecentSearch('user-1', 'Biryani');
  saveRecentSearch('user-1', 'Masala Dosa');
  saveRecentSearch('user-1', 'biryani');
  saveRecentSearch('user-2', 'Pizza');

  assert.deepEqual(getRecentSearches('user-1'), ['biryani', 'Masala Dosa']);
  assert.deepEqual(getRecentSearches('user-2'), ['Pizza']);

  clearRecentSearches('user-1', 'Masala Dosa');
  assert.deepEqual(getRecentSearches('user-1'), ['biryani']);

  clearRecentSearches('user-1');
  assert.deepEqual(getRecentSearches('user-1'), []);
  assert.deepEqual(getRecentSearches('user-2'), ['Pizza']);
});
