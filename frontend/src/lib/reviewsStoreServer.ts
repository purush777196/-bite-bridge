import { MOCK_REVIEWS } from '@/mocks/engagement';
import { MOCK_ORDERS } from '@/mocks/operations';
import { DEMO_USERS } from '@/mocks/users';
import type { Review } from '@/types';
import { generateId } from '@/utils';

const reviews = new Map<string, Review>(MOCK_REVIEWS.map((r) => [r.id, { ...r }]));

export function listReviews(filter: { userId?: string; restaurantId?: string }): Review[] {
  return Array.from(reviews.values()).filter((r) => {
    if (filter.userId && r.userId !== filter.userId) return false;
    if (filter.restaurantId && r.restaurantId !== filter.restaurantId) return false;
    return true;
  });
}

export function createVerifiedReview(input: {
  userId: string;
  orderId: string;
  rating: number;
  comment: string;
}): { ok: true; review: Review } | { ok: false; status: number; error: string } {
  const order = MOCK_ORDERS.find((o) => o.id === input.orderId);
  if (!order) {
    return { ok: false, status: 404, error: 'Order not found.' };
  }
  if (order.customerId !== input.userId) {
    return { ok: false, status: 403, error: 'Forbidden: you can only review your own orders.' };
  }
  if (order.status !== 'delivered') {
    return { ok: false, status: 409, error: 'Only delivered orders can be reviewed.' };
  }
  if (Array.from(reviews.values()).some((r) => r.orderId === input.orderId)) {
    return { ok: false, status: 409, error: 'This order has already been reviewed.' };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, status: 400, error: 'Rating must be an integer between 1 and 5.' };
  }
  const comment = input.comment.trim();
  if (comment.length < 3 || comment.length > 500) {
    return { ok: false, status: 400, error: 'Comment must be between 3 and 500 characters.' };
  }

  const user = DEMO_USERS.find((u) => u.id === input.userId);
  const now = new Date().toISOString();
  const review: Review = {
    id: generateId('rev-'),
    userId: input.userId,
    userName: user?.name ?? 'Verified Customer',
    userAvatar: user?.avatar,
    restaurantId: order.restaurantId,
    orderId: order.id,
    rating: input.rating,
    comment,
    createdAt: now,
    updatedAt: now,
  };

  reviews.set(review.id, review);
  return { ok: true, review };
}
