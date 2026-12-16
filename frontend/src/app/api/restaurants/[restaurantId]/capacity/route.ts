import { NextResponse } from 'next/server';
import {
  getServerRestaurantDailyCapacity,
  updateServerRestaurantDailyCapacity,
} from '@/lib/orderStoreServer';
import type { DailyCapacityConfigInput } from '@/utils/dailyOrderCapacity';

export async function GET(
  _req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await context.params;
  const result = getServerRestaurantDailyCapacity(restaurantId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    restaurantId: result.restaurant.id,
    dailyOrderLimitEnabled: result.restaurant.dailyOrderLimitEnabled ?? false,
    maxDailyOrders: result.restaurant.maxDailyOrders ?? 50,
    capacityStatus: result.status,
  });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId } = await context.params;
  try {
    const body = (await req.json()) as Partial<DailyCapacityConfigInput>;
    const result = updateServerRestaurantDailyCapacity(actorUserId, restaurantId, {
      dailyOrderLimitEnabled: Boolean(body.dailyOrderLimitEnabled),
      maxDailyOrders: Number(body.maxDailyOrders),
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      restaurantId: result.restaurant.id,
      dailyOrderLimitEnabled: result.restaurant.dailyOrderLimitEnabled ?? false,
      maxDailyOrders: result.restaurant.maxDailyOrders ?? 50,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
