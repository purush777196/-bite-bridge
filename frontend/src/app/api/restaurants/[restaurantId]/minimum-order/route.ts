import { NextResponse } from 'next/server';
import {
  getServerRestaurantMinimumOrder,
  updateServerRestaurantMinimumOrder,
} from '@/lib/orderStoreServer';
import type { MinimumOrderConfigInput } from '@/utils/minimumOrder';

export async function GET(
  _req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await context.params;
  const result = getServerRestaurantMinimumOrder(restaurantId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    restaurantId: result.restaurant.id,
    minimumOrderEnabled: result.restaurant.minimumOrderEnabled ?? true,
    minimumOrder: result.restaurant.minimumOrder,
    pickupMinimumOrder: result.restaurant.pickupMinimumOrder ?? 0,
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
    const body = (await req.json()) as Partial<MinimumOrderConfigInput>;
    const result = updateServerRestaurantMinimumOrder(actorUserId, restaurantId, {
      minimumOrderEnabled: Boolean(body.minimumOrderEnabled),
      minimumOrder: Number(body.minimumOrder),
      pickupMinimumOrder: Number(body.pickupMinimumOrder ?? 0),
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      restaurantId: result.restaurant.id,
      minimumOrderEnabled: result.restaurant.minimumOrderEnabled ?? true,
      minimumOrder: result.restaurant.minimumOrder,
      pickupMinimumOrder: result.restaurant.pickupMinimumOrder ?? 0,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
