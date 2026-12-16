import { NextResponse } from 'next/server';
import {
  buildAuthorizedReorder,
  getServerOrderById,
  resolveCheckoutActorId,
} from '@/lib/orderStoreServer';

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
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
    return NextResponse.json({ error: 'Forbidden: cannot reorder another customer order.' }, { status: 403 });
  }

  const payload = buildAuthorizedReorder(order);
  if (payload.items.length === 0) {
    return NextResponse.json(
      { error: 'None of the items from this order are currently available.', unavailableItems: payload.unavailableItems },
      { status: 409 }
    );
  }

  return NextResponse.json(payload);
}
