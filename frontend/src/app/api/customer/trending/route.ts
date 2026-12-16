import { NextResponse } from 'next/server';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_ORDERS } from '@/mocks/operations';
import { rankTrendingFood } from '@/lib/trendingFood';

export async function GET(req: Request) {
  const rawLimit = new URL(req.url).searchParams.get('limit');
  const limit = rawLimit ? Math.min(20, Math.max(1, Number(rawLimit) || 6)) : 6;
  const trending = rankTrendingFood(MOCK_FOOD_ITEMS, MOCK_ORDERS, limit);
  return NextResponse.json({ trending, total: trending.length });
}
