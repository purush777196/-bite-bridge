import { MOCK_FOOD_ITEMS, MOCK_RESTAURANTS } from '@/mocks/catalog';

export type FavouriteTargetType = 'restaurant' | 'food';

interface UserFavouritesBucket {
  restaurantIds: Set<string>;
  foodItemIds: Set<string>;
}

const restaurantMap = new Map(MOCK_RESTAURANTS.map((r) => [r.id, r]));
const foodMap = new Map(MOCK_FOOD_ITEMS.map((f) => [f.id, f]));
const store = new Map<string, UserFavouritesBucket>();

function getBucket(userId: string): UserFavouritesBucket {
  let bucket = store.get(userId);
  if (!bucket) {
    bucket = {
      restaurantIds: new Set(userId === 'user-customer-1' ? ['rest-1', 'rest-2'] : []),
      foodItemIds: new Set(userId === 'user-customer-1' ? ['food-1', 'food-4'] : []),
    };
    store.set(userId, bucket);
  }
  return bucket;
}

export function listFavourites(userId: string) {
  const bucket = getBucket(userId);
  const restaurantIds = Array.from(bucket.restaurantIds);
  const foodItemIds = Array.from(bucket.foodItemIds);
  return {
    restaurantIds,
    foodItemIds,
    restaurants: restaurantIds.map((id) => restaurantMap.get(id)).filter(Boolean),
    foodItems: foodItemIds.map((id) => foodMap.get(id)).filter(Boolean),
  };
}

export function addFavourite(
  userId: string,
  targetType: FavouriteTargetType,
  targetId: string
): { ok: true; data: ReturnType<typeof listFavourites> } | { ok: false; status: number; error: string } {
  const bucket = getBucket(userId);

  if (targetType === 'restaurant') {
    if (!restaurantMap.has(targetId)) {
      return { ok: false, status: 404, error: 'Restaurant not found.' };
    }
    if (bucket.restaurantIds.has(targetId)) {
      return { ok: false, status: 409, error: 'Restaurant is already in favourites (unique constraint).' };
    }
    bucket.restaurantIds.add(targetId);
    return { ok: true, data: listFavourites(userId) };
  }

  if (!foodMap.has(targetId)) {
    return { ok: false, status: 404, error: 'Food item not found.' };
  }
  if (bucket.foodItemIds.has(targetId)) {
    return { ok: false, status: 409, error: 'Food item is already in favourites (unique constraint).' };
  }
  bucket.foodItemIds.add(targetId);
  return { ok: true, data: listFavourites(userId) };
}

export function removeFavourite(
  userId: string,
  targetType: FavouriteTargetType,
  targetId: string
): { ok: true; data: ReturnType<typeof listFavourites> } | { ok: false; status: number; error: string } {
  const bucket = getBucket(userId);
  const set = targetType === 'restaurant' ? bucket.restaurantIds : bucket.foodItemIds;
  if (!set.has(targetId)) {
    return { ok: false, status: 404, error: 'Favourite entry not found.' };
  }
  set.delete(targetId);
  return { ok: true, data: listFavourites(userId) };
}
