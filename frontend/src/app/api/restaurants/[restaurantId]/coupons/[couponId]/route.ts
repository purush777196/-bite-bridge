import { NextResponse } from 'next/server';
import {
  toggleRestaurantCouponServer,
  updateRestaurantCouponServer,
} from '@/lib/couponStoreServer';
import type { RestaurantCouponInput } from '@/utils/restaurantCoupons';

export async function PUT(
  req: Request,
  context: { params: Promise<{ restaurantId: string; couponId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId, couponId } = await context.params;
  try {
    const body = (await req.json()) as RestaurantCouponInput;
    const result = updateRestaurantCouponServer(actorUserId, restaurantId, couponId, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ coupon: result.coupon });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ restaurantId: string; couponId: string }> }
) {
  const actorUserId = req.headers.get('x-user-id')?.trim();
  if (!actorUserId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  const { restaurantId, couponId } = await context.params;
  const result = toggleRestaurantCouponServer(actorUserId, restaurantId, couponId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ coupon: result.coupon });
}
