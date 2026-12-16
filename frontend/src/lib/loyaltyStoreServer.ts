import { MOCK_LOYALTY_REWARDS, MOCK_REFERRALS } from '@/mocks/engagement';
import type { LoyaltyReward, ReferralProgram } from '@/types';
import { generateId } from '@/utils';

export interface LoyaltyLedgerEntry {
  id: string;
  userId: string;
  referenceKey: string;
  type: 'earn' | 'redeem' | 'referral';
  pointsDelta: number;
  description: string;
  createdAt: string;
}

export interface ReferralClaim {
  id: string;
  referrerId: string;
  refereeId: string;
  referralCode: string;
  referrerReward: number;
  refereeReward: number;
  createdAt: string;
}

const balances = new Map<string, number>([['user-customer-1', 640]]);
const ledger = new Map<string, LoyaltyLedgerEntry[]>();
const awardKeys = new Set<string>();
const redeemedRewards = new Map<string, Set<string>>();
const referralPrograms: ReferralProgram[] = MOCK_REFERRALS.map((r) => ({ ...r }));
const referralClaims: ReferralClaim[] = [];
const rewards: LoyaltyReward[] = MOCK_LOYALTY_REWARDS.map((r) => ({ ...r }));

function getBalance(userId: string): number {
  return balances.get(userId) ?? 0;
}

function appendLedger(entry: LoyaltyLedgerEntry) {
  const list = ledger.get(entry.userId) ?? [];
  ledger.set(entry.userId, [entry, ...list]);
}

export function getLoyaltySnapshot(userId: string) {
  const userRedeemed = redeemedRewards.get(userId) ?? new Set<string>();
  return {
    userId,
    balance: getBalance(userId),
    ledger: ledger.get(userId) ?? [],
    rewards: rewards.map((r) => ({ ...r, isRedeemed: r.isRedeemed || userRedeemed.has(r.id) })),
    referralPrograms,
    referrals: referralClaims.filter((r) => r.referrerId === userId || r.refereeId === userId),
  };
}

export function awardLoyaltyPoints(input: {
  userId: string;
  referenceKey: string;
  points: number;
  description: string;
  type?: 'earn' | 'referral';
}): { ok: true; balance: number; entry: LoyaltyLedgerEntry } | { ok: false; status: number; error: string } {
  if (!Number.isInteger(input.points) || input.points <= 0) {
    return { ok: false, status: 400, error: 'Points must be a positive integer.' };
  }
  const uniqueKey = `${input.userId}:${input.referenceKey.trim()}`;
  if (awardKeys.has(uniqueKey)) {
    return { ok: false, status: 409, error: 'Duplicate reward award prevented for this referenceKey.' };
  }

  awardKeys.add(uniqueKey);
  const nextBalance = getBalance(input.userId) + input.points;
  balances.set(input.userId, nextBalance);

  const entry: LoyaltyLedgerEntry = {
    id: generateId('led-'),
    userId: input.userId,
    referenceKey: input.referenceKey.trim(),
    type: input.type ?? 'earn',
    pointsDelta: input.points,
    description: input.description.trim(),
    createdAt: new Date().toISOString(),
  };
  appendLedger(entry);
  return { ok: true, balance: nextBalance, entry };
}

export function redeemReward(
  userId: string,
  rewardId: string
): { ok: true; balance: number; entry: LoyaltyLedgerEntry } | { ok: false; status: number; error: string } {
  const reward = rewards.find((r) => r.id === rewardId);
  if (!reward) return { ok: false, status: 404, error: 'Loyalty reward not found.' };

  const userRedeemed = redeemedRewards.get(userId) ?? new Set<string>();
  if (userRedeemed.has(rewardId)) {
    return { ok: false, status: 409, error: 'Reward already redeemed by this user.' };
  }
  const current = getBalance(userId);
  if (current < reward.pointsRequired) {
    return { ok: false, status: 400, error: `Insufficient points (${current}/${reward.pointsRequired}).` };
  }

  userRedeemed.add(rewardId);
  redeemedRewards.set(userId, userRedeemed);
  const nextBalance = current - reward.pointsRequired;
  balances.set(userId, nextBalance);

  const entry: LoyaltyLedgerEntry = {
    id: generateId('led-'),
    userId,
    referenceKey: `redeem:${rewardId}`,
    type: 'redeem',
    pointsDelta: -reward.pointsRequired,
    description: `Redeemed ${reward.title}`,
    createdAt: new Date().toISOString(),
  };
  appendLedger(entry);
  return { ok: true, balance: nextBalance, entry };
}

export function applyReferralReward(input: {
  referrerId: string;
  refereeId: string;
  referralCode: string;
}): { ok: true; referral: ReferralClaim; balance: number } | { ok: false; status: number; error: string } {
  if (input.referrerId === input.refereeId) {
    return { ok: false, status: 400, error: 'Self-referral is not allowed.' };
  }
  const refKey = `referral:${input.referrerId}:${input.refereeId}`;
  if (awardKeys.has(refKey)) {
    return { ok: false, status: 409, error: 'Duplicate referral award prevented for this pair.' };
  }

  awardKeys.add(refKey);
  const program = referralPrograms.find((p) => p.isActive);
  const bonus = program?.referrerReward ?? 150;
  const award = awardLoyaltyPoints({
    userId: input.referrerId,
    referenceKey: `referral-bonus:${input.refereeId}`,
    points: bonus,
    description: `Referral bonus (${input.referralCode})`,
    type: 'referral',
  });
  if (!award.ok) return award;

  const newRef: ReferralClaim = {
    id: generateId('ref-'),
    referrerId: input.referrerId,
    refereeId: input.refereeId,
    referralCode: input.referralCode.trim().toUpperCase(),
    referrerReward: bonus,
    refereeReward: program?.refereeReward ?? 100,
    createdAt: new Date().toISOString(),
  };
  referralClaims.unshift(newRef);
  return { ok: true, referral: newRef, balance: award.balance };
}
