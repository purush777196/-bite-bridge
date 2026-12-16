import { NextResponse } from 'next/server';
import {
  deleteCustomerAddress,
  getAddressById,
  resolveActorId,
  updateCustomerAddress,
} from '@/lib/customerStoreServer';
import type { Address } from '@/types';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = getAddressById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Address not found.' }, { status: 404 });
  }
  if (existing.userId !== actorId) {
    return NextResponse.json({ error: 'Forbidden: ownership check failed.' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<Omit<Address, 'id' | 'userId'>>;
    if (body.pincode !== undefined && !/^\d{6}$/.test(body.pincode.trim())) {
      return NextResponse.json({ error: 'Pincode must be 6 digits.' }, { status: 400 });
    }

    const updated = updateCustomerAddress(id, actorId, {
      ...(body.label !== undefined ? { label: body.label.trim() } : {}),
      ...(body.street !== undefined ? { street: body.street.trim() } : {}),
      ...(body.city !== undefined ? { city: body.city.trim() } : {}),
      ...(body.state !== undefined ? { state: body.state.trim() } : {}),
      ...(body.pincode !== undefined ? { pincode: body.pincode.trim() } : {}),
      ...(body.landmark !== undefined ? { landmark: body.landmark.trim() } : {}),
      ...(body.type !== undefined ? { type: body.type } : {}),
      ...(body.isDefault !== undefined ? { isDefault: body.isDefault } : {}),
    });

    return NextResponse.json({ address: updated });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = getAddressById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Address not found.' }, { status: 404 });
  }
  if (existing.userId !== actorId) {
    return NextResponse.json({ error: 'Forbidden: ownership check failed.' }, { status: 403 });
  }

  deleteCustomerAddress(id, actorId);
  return NextResponse.json({ deleted: true, id });
}
