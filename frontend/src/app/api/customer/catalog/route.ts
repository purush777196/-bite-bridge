import { NextResponse } from 'next/server';
import { MOCK_CATEGORIES, MOCK_FOOD_ITEMS, MOCK_RESTAURANTS } from '@/mocks/catalog';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim().toLowerCase() ?? '';
  const cuisine = searchParams.get('cuisine')?.trim() ?? '';
  const restaurantId = searchParams.get('restaurantId')?.trim() ?? '';
  const minPriceRaw = searchParams.get('minPrice');
  const maxPriceRaw = searchParams.get('maxPrice');
  const minRatingRaw = searchParams.get('minRating');
  const vegOnly = searchParams.get('vegOnly') === 'true';

  const minPrice = minPriceRaw ? Number(minPriceRaw) : 0;
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : Infinity;
  const minRating = minRatingRaw ? Number(minRatingRaw) : 0;

  if (Number.isNaN(minPrice) || Number.isNaN(maxPrice) || Number.isNaN(minRating) || minPrice < 0 || minPrice > maxPrice) {
    return NextResponse.json({ error: 'Invalid numeric filter parameter.' }, { status: 400 });
  }

  const restaurants = MOCK_RESTAURANTS.filter((r) => {
    if (restaurantId && r.id !== restaurantId) return false;
    if (cuisine && cuisine !== 'All' && !r.cuisine.includes(cuisine)) return false;
    if (r.rating < minRating) return false;
    if (q && !r.name.toLowerCase().includes(q) && !r.cuisine.some((c) => c.toLowerCase().includes(q))) {
      return false;
    }
    return true;
  });

  const matchedRestIds = new Set(restaurants.map((r) => r.id));

  const foodItems = MOCK_FOOD_ITEMS.filter((f) => {
    if (restaurantId && f.restaurantId !== restaurantId) return false;
    if (cuisine && cuisine !== 'All' && !matchedRestIds.has(f.restaurantId)) return false;
    if (vegOnly && !f.isVeg) return false;
    if (f.price < minPrice || f.price > maxPrice) return false;
    if (f.rating < minRating) return false;
    if (
      q &&
      !f.name.toLowerCase().includes(q) &&
      !f.description.toLowerCase().includes(q) &&
      !f.tags.some((t) => t.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  return NextResponse.json({
    restaurants,
    categories: MOCK_CATEGORIES,
    foodItems,
    totalRestaurants: restaurants.length,
    totalItems: foodItems.length,
  });
}
