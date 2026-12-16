import { NextResponse } from 'next/server';
import {
  applyReferralReward,
  awardLoyaltyPoints,
  getLoyaltySnapshot,
  redeemReward,
} from '@/lib/loyaltyStoreServer';

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json(getLoyaltySnapshot(userId));
}

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as {
      action?: 'award' | 'redeem' | 'referral';
      referenceKey?: string;
      points?: number;
      description?: string;
      rewardId?: string;
      refereeId?: string;
      referralCode?: string;
    };

    if (body.action === 'redeem') {
      if (!body.rewardId?.trim()) {
        return NextResponse.json({ error: 'rewardId is required.' }, { status: 400 });
      }
      const res = redeemReward(userId, body.rewardId.trim());
      return res.ok
        ? NextResponse.json(res)
        : NextResponse.json({ error: res.error }, { status: res.status });
    }

    if (body.action === 'referral') {
      if (!body.refereeId?.trim() || !body.referralCode?.trim()) {
        return NextResponse.json({ error: 'refereeId and referralCode are required.' }, { status: 400 });
      }
      const res = applyReferralReward({
        referrerId: userId,
        refereeId: body.refereeId.trim(),
        referralCode: body.referralCode,
      });
      return res.ok
        ? NextResponse.json(res, { status: 201 })
        : NextResponse.json({ error: res.error }, { status: res.status });
    }

    if (body.action === 'award') {
      if (!body.referenceKey?.trim() || typeof body.points !== 'number') {
        return NextResponse.json({ error: 'referenceKey and numeric points are required.' }, { status: 400 });
      }
      const res = awardLoyaltyPoints({
        userId,
        referenceKey: body.referenceKey,
        points: body.points,
        description: body.description ?? 'Order loyalty credit',
      });
      return res.ok
        ? NextResponse.json(res, { status: 201 })
        : NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ error: 'action must be "award", "redeem", or "referral".' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
