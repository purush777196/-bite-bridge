import { NextResponse } from 'next/server';
import {
  getCustomerProfile,
  resolveActorId,
  updateCustomerProfile,
} from '@/lib/customerStoreServer';

export async function GET(req: Request) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  const targetId = new URL(req.url).searchParams.get('targetUserId') ?? actorId;
  if (targetId !== actorId) {
    return NextResponse.json({ error: 'Forbidden: cannot access another customer profile.' }, { status: 403 });
  }

  const profile = getCustomerProfile(actorId);
  if (!profile) {
    return NextResponse.json({ error: 'Customer profile not found.' }, { status: 404 });
  }
  return NextResponse.json({ profile });
}

export async function PATCH(req: Request) {
  const actorId = resolveActorId(req);
  if (!actorId) {
    return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      userId?: string;
      name?: string;
      phone?: string;
      preferences?: { theme?: 'light' | 'dark' | 'system'; notifications?: boolean; language?: string; currency?: 'INR' };
    };

    if (body.userId && body.userId !== actorId) {
      return NextResponse.json({ error: 'Forbidden: ownership check failed.' }, { status: 403 });
    }

    const name = body.name?.trim();
    const phone = body.phone?.trim();
    if (name !== undefined && name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
    }
    if (phone !== undefined && !/^\d{10}$/.test(phone)) {
      return NextResponse.json({ error: 'Phone must be a 10-digit number.' }, { status: 400 });
    }

    const updated = updateCustomerProfile(actorId, {
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(body.preferences ? { preferences: body.preferences } : {}),
    });

    if (!updated) {
      return NextResponse.json({ error: 'Customer profile not found.' }, { status: 404 });
    }
    return NextResponse.json({ profile: updated });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
