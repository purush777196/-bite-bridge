import { NextResponse } from 'next/server';
import { resolveActorId } from '@/lib/customerStoreServer';
import {
  addToServerCart,
  clearOrRemoveServerCart,
  getServerCart,
  updateServerCartQuantity,
} from '@/lib/cartStoreServer';
import type { SelectedCustomization } from '@/types';

export async function GET(req: Request) {
  const userId = resolveActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json({ cart: getServerCart(userId) });
}

export async function POST(req: Request) {
  const userId = resolveActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as {
      foodItemId?: string;
      quantity?: number;
      customizations?: SelectedCustomization[];
      specialInstructions?: string;
      replaceRestaurant?: boolean;
    };
    if (!body.foodItemId) {
      return NextResponse.json({ error: 'foodItemId is required.' }, { status: 400 });
    }
    const result = addToServerCart(userId, {
      foodItemId: body.foodItemId,
      quantity: body.quantity ?? 1,
      customizations: body.customizations,
      specialInstructions: body.specialInstructions,
      replaceRestaurant: body.replaceRestaurant,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ cart: result.cart }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const userId = resolveActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { itemId?: string; quantity?: number };
    if (!body.itemId || body.quantity === undefined) {
      return NextResponse.json({ error: 'itemId and quantity are required.' }, { status: 400 });
    }
    const result = updateServerCartQuantity(userId, body.itemId, body.quantity);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ cart: result.cart });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const userId = resolveActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  const itemId = new URL(req.url).searchParams.get('itemId') ?? undefined;
  return NextResponse.json({ cart: clearOrRemoveServerCart(userId, itemId) });
}
