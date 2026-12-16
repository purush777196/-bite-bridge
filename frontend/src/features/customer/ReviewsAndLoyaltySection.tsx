'use client';

import { useMemo, useState } from 'react';
import { Award, CheckCircle2, MessageSquareReply, Star } from 'lucide-react';
import { EmptyState } from '@/components/ui/States';
import type { Order, Restaurant, Review } from '@/types';
import { formatDateTime } from '@/utils';

interface ReviewsAndLoyaltySectionProps {
  reviews: Review[];
  restaurants: Restaurant[];
  pastOrders: Order[];
  loyaltyPoints: number;
  currentUserId: string;
  onRateOrder: (orderId: string) => void;
  onOpenRewards: () => void;
}

export function ReviewsAndLoyaltySection({
  reviews,
  restaurants,
  pastOrders,
  loyaltyPoints,
  currentUserId,
  onRateOrder,
  onOpenRewards,
}: ReviewsAndLoyaltySectionProps) {
  const [starFilter, setStarFilter] = useState<number>(0);

  const restMap = useMemo(() => new Map(restaurants.map((r) => [r.id, r.name])), [restaurants]);

  const myReviews = useMemo(
    () => reviews.filter((r) => r.userId === currentUserId || r.userId === 'user-customer-1'),
    [reviews, currentUserId]
  );

  const pendingReviews = useMemo(
    () => pastOrders.filter((o) => o.status === 'delivered' && !o.rating),
    [pastOrders]
  );

  const filteredReviews = useMemo(
    () => (starFilter === 0 ? myReviews : myReviews.filter((r) => r.rating === starFilter)),
    [myReviews, starFilter]
  );

  const avgRating =
    myReviews.length > 0
      ? (myReviews.reduce((sum, r) => sum + r.rating, 0) / myReviews.length).toFixed(1)
      : '—';

  return (
    <div className="space-y-6">
      {/* Loyalty Balance & Ratings Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-r from-[#F97316] to-[#16A34A] p-5 text-white shadow-md md:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider opacity-90">BiteRewards Balance</p>
              <p className="mt-1 font-heading text-3xl font-extrabold">{loyaltyPoints} pts</p>
              <p className="mt-1 text-xs opacity-90">Earn points on every delivered order and verified review.</p>
            </div>
            <Award className="h-8 w-8 shrink-0 opacity-90" />
          </div>
          <button
            type="button"
            onClick={onOpenRewards}
            className="mt-4 w-fit rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/30"
          >
            Redeem Vouchers →
          </button>
        </div>

        <div className="flex flex-col justify-center rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Your Review Activity</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-heading text-3xl font-extrabold text-slate-900 dark:text-white">{avgRating}</span>
            <Star className="h-5 w-5 fill-[#FACC15] text-[#FACC15]" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {myReviews.length} submitted • {pendingReviews.length} awaiting review
          </p>
        </div>
      </div>

      {/* Delivered Orders Pending Review */}
      {pendingReviews.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-950/20">
          <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
            Delivered Orders Awaiting Your Rating ({pendingReviews.length})
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {pendingReviews.map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate font-heading text-xs font-bold text-slate-900 dark:text-white">
                    {restMap.get(ord.restaurantId) ?? 'Partner Restaurant'}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {ord.orderNumber} • {ord.items.map((i) => `${i.quantity}x ${i.foodItem.name}`).join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRateOrder(ord.id)}
                  className="shrink-0 rounded-xl bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C]"
                >
                  Rate Meal
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Submitted Reviews */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white">
            Submitted Ratings & Reviews
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[0, 5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStarFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  starFilter === s
                    ? 'bg-[#F97316] text-white'
                    : 'bg-white text-slate-600 hover:bg-orange-50 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {s === 0 ? 'All' : `${s}★`}
              </button>
            ))}
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <EmptyState
            icon={<Star className="h-8 w-8" />}
            title="No reviews match this filter"
            description="Rate any delivered order from your history or above to share feedback with partner kitchens."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                      {(rev.restaurantId && restMap.get(rev.restaurantId)) || 'Partner Restaurant'}
                    </h4>
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                      <CheckCircle2 className="h-3 w-3" /> Verified Order #{rev.orderId.slice(-6)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    {rev.rating} <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" />
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">{rev.comment}</p>
                <p className="mt-2 text-[11px] text-slate-400">{formatDateTime(rev.createdAt)}</p>

                {rev.reply && (
                  <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F97316]">
                      <MessageSquareReply className="h-3.5 w-3.5" /> {rev.reply.userName} replied
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{rev.reply.comment}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
