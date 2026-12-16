import { NextResponse } from 'next/server';
import { listServerOrdersForCustomer, resolveCheckoutActorId } from '@/lib/orderStoreServer';

const PAST_STATUSES = new Set(['delivered', 'cancelled', 'refunded']);

export async function GET(req: Request) {
  const userId = resolveCheckoutActorId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  const filter = new URL(req.url).searchParams.get('status');
  const all = listServerOrdersForCustomer(userId);
  const orders =
    filter === 'active'
      ? all.filter((o) => !PAST_STATUSES.has(o.status))
      : filter === 'past'
        ? all.filter((o) => PAST_STATUSES.has(o.status))
        : all;

  return NextResponse.json({ orders, total: orders.length });
}
