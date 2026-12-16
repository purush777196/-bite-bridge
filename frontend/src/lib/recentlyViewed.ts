export const MAX_RECENTLY_VIEWED = 8;

const viewedByUser = new Map<string, string[]>();

export function recordViewedDishInList(currentIds: string[], foodItemId: string): string[] {
  const id = foodItemId.trim();
  if (!id) return [...currentIds];
  return [id, ...currentIds.filter((x) => x !== id)].slice(0, MAX_RECENTLY_VIEWED);
}

export function getRecentlyViewedIds(userId: string): string[] {
  return [...(viewedByUser.get(userId) ?? [])];
}

export function recordRecentlyViewed(userId: string, foodItemId: string): string[] {
  const next = recordViewedDishInList(viewedByUser.get(userId) ?? [], foodItemId);
  viewedByUser.set(userId, next);
  return [...next];
}

export function clearRecentlyViewed(userId: string, foodItemId?: string): string[] {
  if (!foodItemId) {
    viewedByUser.delete(userId);
    return [];
  }
  const next = (viewedByUser.get(userId) ?? []).filter((id) => id !== foodItemId.trim());
  viewedByUser.set(userId, next);
  return [...next];
}
