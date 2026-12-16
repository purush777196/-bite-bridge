import type { FoodItem, Restaurant } from '@/types';

export interface RestaurantComparisonRow {
  restaurantId: string;
  name: string;
  cuisine: string[];
  rating: number;
  reviewCount: number;
  deliveryMinutes: number | null;
  deliveryFee: number;
  minimumOrder: number;
  availableDishCount: number;
  minDishPrice: number | null;
  avgDishPrice: number | null;
  maxDishPrice: number | null;
}

export function buildRestaurantComparisons(
  restaurants: Restaurant[],
  foodItems: FoodItem[],
  selectedIds: string[]
): RestaurantComparisonRow[] {
  const uniqueIds = Array.from(new Set(selectedIds)).slice(0, 3);
  const restMap = new Map(restaurants.map((r) => [r.id, r]));

  return uniqueIds
    .map((id) => restMap.get(id))
    .filter((r): r is Restaurant => Boolean(r))
    .map((rest) => {
      const dishes = foodItems.filter((f) => f.restaurantId === rest.id && f.isAvailable);
      const prices = dishes.map((d) => d.price);
      const count = prices.length;
      const sum = prices.reduce((s, p) => s + p, 0);

      return {
        restaurantId: rest.id,
        name: rest.name,
        cuisine: rest.cuisine,
        rating: rest.rating,
        reviewCount: rest.reviewCount,
        deliveryMinutes: rest.deliveryTime > 0 ? rest.deliveryTime : null,
        deliveryFee: rest.deliveryFee,
        minimumOrder: rest.minimumOrder,
        availableDishCount: count,
        minDishPrice: count > 0 ? Math.min(...prices) : null,
        avgDishPrice: count > 0 ? Math.round(sum / count) : null,
        maxDishPrice: count > 0 ? Math.max(...prices) : null,
      };
    });
}
