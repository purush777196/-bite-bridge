'use client';

import { Check, ChefHat, Clock, PackageCheck, Truck, Utensils } from 'lucide-react';
import type { OrderStatus } from '@/types';
import { cn } from '@/utils';

const STEPS: { key: OrderStatus; label: string; icon: typeof Clock }[] = [
  { key: 'pending', label: 'Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: PackageCheck },
  { key: 'out_for_delivery', label: 'On the Way', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Utensils },
];

const ORDER_INDEX: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  ready: 3,
  picked_up: 4,
  out_for_delivery: 4,
  delivered: 5,
  cancelled: -1,
  refunded: -1,
};

export function OrderTimeline({ status }: { status: OrderStatus }) {
  const activeIdx = ORDER_INDEX[status] ?? 0;

  if (status === 'cancelled' || status === 'refunded') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
        This order was {status}. Any paid amount is automatically queued for refund.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx <= activeIdx;
        const current = idx === activeIdx;
        return (
          <div key={step.key} className="flex flex-col items-center text-center">
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all',
                done
                  ? 'border-[#16A34A] bg-[#16A34A] text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800',
                current && 'ring-4 ring-orange-500/25 border-[#F97316] bg-[#F97316]'
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <span
              className={cn(
                'mt-1.5 text-[11px] font-semibold',
                done ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
