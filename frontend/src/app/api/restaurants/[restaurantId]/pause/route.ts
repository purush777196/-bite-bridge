import { NextResponse } from 'next/server';
import {
  getServerRestaurantPauseStatus,
  pauseServerRestaurantOrders,
  resumeServerRestaurantOrders,
} from '@/lib/orderStoreServer';
import type { OrderPauseInput } from '@/utils/orderPause';

export async function GET(
  _req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await context.params;
  const result = getServerRestaurantPauseStatus(restaurantId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    restaurantId: result.restaurant.id,
    pause: result.pause,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId } = await context.params;
  try {
    const body = (await req.json()) as Partial<OrderPauseInput>;
    const result = pauseServerRestaurantOrders(actorUserId, restaurantId, {
      durationMinutes: body.durationMinutes === undefined ? 30 : body.durationMinutes,
      reason: body.reason ?? 'Kitchen Overload',
      customNote: body.customNote,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      restaurantId: result.restaurant.id,
      orderPause: result.restaurant.orderPause,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId } = await context.params;
  const result = resumeServerRestaurantOrders(actorUserId, restaurantId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    restaurantId: result.restaurant.id,
    orderPause: null,
  });
}
