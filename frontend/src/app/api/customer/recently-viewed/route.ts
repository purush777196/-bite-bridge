import { NextResponse } from 'next/server';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import {
  clearRecentlyViewed,
  getRecentlyViewedIds,
  recordRecentlyViewed,
} from '@/lib/recentlyViewed';

const validFoodIds = new Set(MOCK_FOOD_ITEMS.map((f) => f.id));

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json({ foodItemIds: getRecentlyViewedIds(userId) });
}

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { foodItemId?: string };
    const id = body.foodItemId?.trim();
    if (!id || !validFoodIds.has(id)) {
      return NextResponse.json({ error: 'Valid foodItemId is required.' }, { status: 400 });
    }
    return NextResponse.json({ foodItemIds: recordRecentlyViewed(userId, id) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  const id = new URL(req.url).searchParams.get('foodItemId') ?? undefined;
  return NextResponse.json({ foodItemIds: clearRecentlyViewed(userId, id) });
}
