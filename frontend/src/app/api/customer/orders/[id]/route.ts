import { NextResponse } from 'next/server';
import { getServerOrderById, resolveCheckoutActorId } from '@/lib/orderStoreServer';

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = resolveCheckoutActorId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  const { id } = await context.params;
  const order = getServerOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }
  if (order.customerId !== userId) {
    return NextResponse.json({ error: 'Forbidden: cannot view another customer order.' }, { status: 403 });
  }

  return NextResponse.json({
    order,
    tracking: {
      currentStatus: order.status,
      statusHistory: order.statusHistory,
      estimatedDeliveryTime: order.estimatedDeliveryTime,
      actualDeliveryTime: order.actualDeliveryTime,
      otp: order.otp,
    },
  });
}
