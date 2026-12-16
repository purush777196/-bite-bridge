import { NextResponse } from 'next/server';
import {
  createRestaurantCouponServer,
  listRestaurantCouponsServer,
} from '@/lib/couponStoreServer';
import type { RestaurantCouponInput } from '@/utils/restaurantCoupons';

export async function GET(
  req: Request,
  context: { params: Promise<{ restaurantId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId } = await context.params;
  const result = listRestaurantCouponsServer(actorUserId, restaurantId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ coupons: result.coupons });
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
    const body = (await req.json()) as RestaurantCouponInput;
    const result = createRestaurantCouponServer(actorUserId, restaurantId, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ coupon: result.coupon }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
