'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Gauge } from 'lucide-react';
import { toast } from 'sonner';
import { usePlatformStore } from '@/stores/platformStore';
import type { Order, Restaurant } from '@/types';
import {
  evaluateDailyOrderCapacity,
  validateDailyCapacityConfig,
} from '@/utils/dailyOrderCapacity';

interface DailyOrderCapacityCardProps {
  restaurant: Restaurant;
  orders: Order[];
}

export function DailyOrderCapacityCard({ restaurant, orders }: DailyOrderCapacityCardProps) {
  const { updateRestaurantDailyCapacity } = usePlatformStore();

  const [enabled, setEnabled] = useState<boolean>(Boolean(restaurant.dailyOrderLimitEnabled));
  const [maxInput, setMaxInput] = useState<string>(String(restaurant.maxDailyOrders ?? 50));

  const status = useMemo(
    () => evaluateDailyOrderCapacity(restaurant, orders),
    [restaurant, orders]
  );

  const badgeClass =
    status.badgeLabel === 'Capacity Reached'
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
      : status.badgeLabel === 'Near Capacity'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
      : status.badgeLabel === 'Active Limit'
      ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

  const progressColor = status.capacityReached
    ? 'bg-rose-600'
    : status.isWarning80
    ? 'bg-[#F97316]'
    : 'bg-[#16A34A]';

  const handleSave = () => {
    const parsedMax = Number(maxInput);
    const config = {
      dailyOrderLimitEnabled: enabled,
      maxDailyOrders: parsedMax,
    };
    const err = validateDailyCapacityConfig(config);
    if (err) {
      toast.error(err);
      return;
    }
    const res = updateRestaurantDailyCapacity(restaurant.id, config);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <div className="max-w-xl rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Gauge className="h-5 w-5 text-[#F97316]" /> Daily Order Capacity
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Resets automatically on restaurant local date ({status.localDateKey}) • Excludes cancelled & rejected orders.
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeClass}`}>
          {status.badgeLabel}
        </span>
      </div>

      {/* Live Utilization Stats */}
      <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-slate-500">Accepted Today</p>
            <p className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-100">
              {status.acceptedTodayCount}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Daily Limit</p>
            <p className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-100">
              {status.enabled ? status.maxDailyOrders : 'Unlimited'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Remaining</p>
            <p
              className={`font-heading text-base font-extrabold ${
                status.capacityReached ? 'text-rose-600' : 'text-[#16A34A]'
              }`}
            >
              {status.enabled ? status.remainingCapacity : '∞'}
            </p>
          </div>
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span>Capacity Utilization</span>
            <span>{status.enabled ? `${status.utilizationPercent}%` : 'Limit Disabled'}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className={`h-full rounded-full transition-all ${progressColor}`}
              style={{ width: `${status.enabled ? status.utilizationPercent : 0}%` }}
            />
          </div>
        </div>

        {status.isWarning80 && (
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            Warning: {status.utilizationPercent}% of daily capacity used ({status.remainingCapacity} remaining).
          </div>
        )}

        {status.capacityReached && (
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            Capacity Reached: New order acceptance is paused until tomorrow or limit increase.
          </div>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700">
          <span>Enable Daily Order Limit</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#F97316]"
          />
        </label>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Maximum Orders Per Day
          </label>
          <input
            type="number"
            min={1}
            step={1}
            disabled={!enabled}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#F97316]"
        >
          Save Capacity Settings
        </button>
      </div>
    </div>
  );
}
