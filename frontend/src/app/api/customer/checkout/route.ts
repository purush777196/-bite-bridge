import { NextResponse } from 'next/server';
import {
  executeAtomicCheckout,
  resolveCheckoutActorId,
  type CheckoutLineInput,
} from '@/lib/orderStoreServer';
import type { PaymentMethod } from '@/types';

const ALLOWED_METHODS = new Set<PaymentMethod>(['upi', 'card', 'wallet', 'netbanking', 'cod']);

export async function POST(req: Request) {
  const userId = resolveCheckoutActorId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      idempotencyKey?: string;
      addressId?: string;
      paymentMethod?: PaymentMethod;
      couponCode?: string;
      specialInstructions?: string;
      items?: CheckoutLineInput[];
    };

    const idempotencyKey = req.headers.get('idempotency-key')?.trim() || body.idempotencyKey?.trim();
    if (!idempotencyKey) {
      return NextResponse.json({ error: 'Idempotency-Key header or idempotencyKey is required.' }, { status: 400 });
    }
    if (!body.addressId) {
      return NextResponse.json({ error: 'addressId is required.' }, { status: 400 });
    }
    const paymentMethod = body.paymentMethod ?? 'upi';
    if (!ALLOWED_METHODS.has(paymentMethod)) {
      return NextResponse.json({ error: 'Unsupported paymentMethod.' }, { status: 400 });
    }

    const result = executeAtomicCheckout({
      userId,
      idempotencyKey,
      addressId: body.addressId,
      paymentMethod,
      couponCode: body.couponCode,
      specialInstructions: body.specialInstructions,
      items: body.items ?? [],
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { order: result.order, idempotentReplay: result.replayed },
      { status: result.replayed ? 200 : 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
