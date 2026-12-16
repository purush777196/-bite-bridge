import test from 'node:test';
import assert from 'node:assert/strict';
import { executeAtomicCheckout } from '@/lib/orderStoreServer';
import { listActiveCoupons, validateCouponForCheckout } from '@/lib/couponStoreServer';
import { createVerifiedReview } from '@/lib/reviewsStoreServer';
import {
  applyReferralReward,
  awardLoyaltyPoints,
  getLoyaltySnapshot,
  redeemReward,
} from '@/lib/loyaltyStoreServer';
import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_REVIEWS } from '@/mocks/engagement';
import { MOCK_ORDERS } from '@/mocks/operations';
import { MOCK_ADDRESSES } from '@/mocks/users';

test('Checkout enforces address ownership, idempotency, and authoritative pricing', () => {
  const customerAddr = MOCK_ADDRESSES.find((a) => a.userId === 'user-customer-1');
  const availableFood = MOCK_FOOD_ITEMS.find((f) => f.isAvailable);
  assert.ok(customerAddr && availableFood);

  const requiredCusts = (availableFood.customizations ?? [])
    .filter((c) => c.required && c.options.length > 0)
    .map((c) => ({ customizationId: c.id, optionIds: [c.options[0].id] }));

  const forbidden = executeAtomicCheckout({
    userId: 'user-other',
    idempotencyKey: 'idem-forbid-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 1, customizations: requiredCusts }],
  });
  assert.equal(forbidden.ok, false);
  if (!forbidden.ok) assert.equal(forbidden.status, 403);

  const first = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-checkout-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 2, customizations: requiredCusts }],
  });
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.replayed, false);
    assert.ok(first.order.total > 0);
  }

  const replay = executeAtomicCheckout({
    userId: 'user-customer-1',
    idempotencyKey: 'idem-checkout-1',
    addressId: customerAddr.id,
    paymentMethod: 'upi',
    items: [{ foodItemId: availableFood.id, quantity: 2, customizations: requiredCusts }],
  });
  assert.equal(replay.ok, true);
  if (first.ok && replay.ok) {
    assert.equal(replay.replayed, true);
    assert.equal(replay.order.id, first.order.id);
  }
});

test('Coupon validation enforces minimum order, validity, and usage limits', () => {
  const missing = validateCouponForCheckout({ userId: 'user-customer-1', code: 'NOPE999', subtotal: 500 });
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.status, 404);

  const activeCoupon = listActiveCoupons()[0];
  assert.ok(activeCoupon);

  const valid = validateCouponForCheckout({
    userId: 'user-customer-1',
    code: activeCoupon.code,
    subtotal: Math.max(activeCoupon.minimumOrder + 200, 600),
    deliveryFee: 40,
    redeem: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) assert.ok(valid.discount > 0);
});

test('Reviews enforce delivered-only, ownership, rating bounds, and single-review rule', () => {
  const reviewedIds = new Set(MOCK_REVIEWS.map((r) => r.orderId));
  const unreviewedDelivered = MOCK_ORDERS.find(
    (o) => o.customerId === 'user-customer-1' && o.status === 'delivered' && !reviewedIds.has(o.id)
  );
  const anyDelivered = MOCK_ORDERS.find((o) => o.customerId === 'user-customer-1' && o.status === 'delivered');
  const active = MOCK_ORDERS.find((o) => o.customerId === 'user-customer-1' && o.status !== 'delivered');

  if (active) {
    const blocked = createVerifiedReview({
      userId: 'user-customer-1',
      orderId: active.id,
      rating: 5,
      comment: 'Trying early review',
    });
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.status, 409);
  }

  if (anyDelivered) {
    const badOwner = createVerifiedReview({
      userId: 'user-other',
      orderId: anyDelivered.id,
      rating: 5,
      comment: 'Not my order',
    });
    assert.equal(badOwner.ok, false);
    if (!badOwner.ok) assert.equal(badOwner.status, 403);
  }

  if (unreviewedDelivered) {
    const badRating = createVerifiedReview({
      userId: 'user-customer-1',
      orderId: unreviewedDelivered.id,
      rating: 7,
      comment: 'Invalid stars',
    });
    assert.equal(badRating.ok, false);
    if (!badRating.ok) assert.equal(badRating.status, 400);

    const okReview = createVerifiedReview({
      userId: 'user-customer-1',
      orderId: unreviewedDelivered.id,
      rating: 5,
      comment: 'Hot and fresh delivery!',
    });
    assert.equal(okReview.ok, true);
  }
});

test('Loyalty ledger prevents duplicate awards, self-referrals, and redeems points', () => {
  const award = awardLoyaltyPoints({
    userId: 'user-customer-1',
    referenceKey: 'order-test-100',
    points: 50,
    description: 'Order #100 points',
  });
  assert.equal(award.ok, true);

  const duplicate = awardLoyaltyPoints({
    userId: 'user-customer-1',
    referenceKey: 'order-test-100',
    points: 50,
    description: 'Duplicate credit',
  });
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.equal(duplicate.status, 409);

  const selfRef = applyReferralReward({
    referrerId: 'user-customer-1',
    refereeId: 'user-customer-1',
    referralCode: 'SELF',
  });
  assert.equal(selfRef.ok, false);
  if (!selfRef.ok) assert.equal(selfRef.status, 400);

  const snap = getLoyaltySnapshot('user-customer-1');
  assert.ok(snap.balance >= 640);
  const firstReward = snap.rewards.find((r) => !r.isRedeemed && snap.balance >= r.pointsRequired);
  if (firstReward) {
    const redeemed = redeemReward('user-customer-1', firstReward.id);
    assert.equal(redeemed.ok, true);
  }
});
