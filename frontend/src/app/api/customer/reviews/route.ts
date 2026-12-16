import { NextResponse } from 'next/server';
import { createVerifiedReview, listReviews } from '@/lib/reviewsStoreServer';

function getActorId(req: Request): string | null {
  return req.headers.get('x-user-id')?.trim() || null;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const restaurantId = searchParams.get('restaurantId')?.trim() || undefined;
  const mine = searchParams.get('mine') === 'true';

  if (mine) {
    const userId = getActorId(req);
    if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
    return NextResponse.json({ reviews: listReviews({ userId, restaurantId }) });
  }

  return NextResponse.json({ reviews: listReviews({ restaurantId }) });
}

export async function POST(req: Request) {
  const userId = getActorId(req);
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { orderId?: string; rating?: number; comment?: string };
    const orderId = body.orderId?.trim();
    if (!orderId || body.rating === undefined || !body.comment) {
      return NextResponse.json({ error: 'orderId, rating (1-5), and comment are required.' }, { status: 400 });
    }

    const result = createVerifiedReview({
      userId,
      orderId,
      rating: Number(body.rating),
      comment: body.comment,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ review: result.review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
