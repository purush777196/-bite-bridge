import { NextResponse } from 'next/server';
import { listActiveCoupons, validateCouponForCheckout } from '@/lib/couponStoreServer';

export async function GET() {
  return NextResponse.json({ coupons: listActiveCoupons() });
}

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      code?: string;
      subtotal?: number;
      restaurantId?: string;
      deliveryFee?: number;
      redeem?: boolean;
    };

    if (!body.code?.trim() || typeof body.subtotal !== 'number' || body.subtotal < 0) {
      return NextResponse.json({ error: 'Valid code and non-negative subtotal are required.' }, { status: 400 });
    }

    const result = validateCouponForCheckout({
      userId,
      code: body.code,
      subtotal: body.subtotal,
      restaurantId: body.restaurantId,
      deliveryFee: body.deliveryFee,
      redeem: Boolean(body.redeem),
    });

    if (!result.ok) {
      return NextResponse.json({ valid: false, error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      valid: true,
      code: result.coupon.code,
      type: result.coupon.type,
      discount: result.discount,
      freeDelivery: result.freeDelivery,
      coupon: result.coupon,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
