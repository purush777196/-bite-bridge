import type { FoodItem, Order } from '@/types';

export interface TrendingDish {
  item: FoodItem;
  completedQuantity: number;
}

export function rankTrendingFood(
  foodItems: FoodItem[],
  orders: Order[],
  limit = 6
): TrendingDish[] {
  const qtyByFoodId = new Map<string, number>();

  for (const order of orders) {
    if (order.status !== 'delivered') continue;
    for (const line of order.items) {
      qtyByFoodId.set(line.foodItemId, (qtyByFoodId.get(line.foodItemId) ?? 0) + line.quantity);
    }
  }

  return foodItems
    .filter((f) => f.isAvailable && (qtyByFoodId.get(f.id) ?? 0) > 0)
    .map((item) => ({
      item,
      completedQuantity: qtyByFoodId.get(item.id) ?? 0,
    }))
    .sort((a, b) => b.completedQuantity - a.completedQuantity || b.item.rating - a.item.rating)
    .slice(0, limit);
}
