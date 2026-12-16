import { NextResponse } from 'next/server';
import {
  addFavourite,
  listFavourites,
  removeFavourite,
  type FavouriteTargetType,
} from '@/lib/favouritesStoreServer';

function getActorId(req: Request): string | null {
  return req.headers.get('x-user-id')?.trim() || null;
}

function isValidTargetType(val: unknown): val is FavouriteTargetType {
  return val === 'restaurant' || val === 'food';
}

export async function GET(req: Request) {
  const userId = getActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json(listFavourites(userId));
}

export async function POST(req: Request) {
  const userId = getActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { targetType?: unknown; targetId?: string };
    const targetId = body.targetId?.trim();
    if (!isValidTargetType(body.targetType) || !targetId) {
      return NextResponse.json({ error: 'targetType ("restaurant"|"food") and targetId are required.' }, { status: 400 });
    }

    const result = addFavourite(userId, body.targetType, targetId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const userId = getActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const targetType = searchParams.get('targetType');
  const targetId = searchParams.get('targetId')?.trim();
  if (!isValidTargetType(targetType) || !targetId) {
    return NextResponse.json({ error: 'targetType and targetId query params are required.' }, { status: 400 });
  }

  const result = removeFavourite(userId, targetType, targetId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result.data);
}
