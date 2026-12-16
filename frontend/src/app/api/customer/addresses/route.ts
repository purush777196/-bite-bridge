import { NextResponse } from 'next/server';
import {
  createCustomerAddress,
  listCustomerAddresses,
  resolveActorId,
} from '@/lib/customerStoreServer';
import type { Address } from '@/types';

export async function GET(req: Request) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }
  return NextResponse.json({ addresses: listCustomerAddresses(actorId) });
}

export async function POST(req: Request) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<Address>;
    if (body.userId && body.userId !== actorId) {
      return NextResponse.json({ error: 'Forbidden: cannot create address for another user.' }, { status: 403 });
    }

    const label = body.label?.trim();
    const street = body.street?.trim();
    const city = body.city?.trim();
    const state = body.state?.trim();
    const pincode = body.pincode?.trim();

    if (!label || !street || !city || !state || !pincode || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: 'Valid label, street, city, state, and 6-digit pincode are required.' },
        { status: 400 }
      );
    }

    const type: Address['type'] =
      body.type === 'home' || body.type === 'work' || body.type === 'other' ? body.type : 'home';

    const created = createCustomerAddress(actorId, {
      type,
      label,
      street,
      city,
      state,
      pincode,
      landmark: body.landmark?.trim(),
      isDefault: Boolean(body.isDefault),
      coordinates: body.coordinates,
    });

    return NextResponse.json({ address: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
