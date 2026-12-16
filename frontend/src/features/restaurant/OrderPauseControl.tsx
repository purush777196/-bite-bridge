'use client';

import { useEffect, useState } from 'react';
import { Clock, PauseCircle, PlayCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { usePlatformStore } from '@/stores/platformStore';
import type { Order, PauseDurationMinutes, PauseReason, Restaurant } from '@/types';
import {
  PAUSE_DURATIONS,
  PAUSE_REASONS,
  canRestaurantAcceptOrders,
  evaluateOrderPauseStatus,
} from '@/utils/orderPause';

interface OrderPauseControlProps {
  restaurant: Restaurant;
  orders: Order[];
}

export function OrderPauseControl({ restaurant, orders }: OrderPauseControlProps) {
  const { pauseRestaurantOrders, resumeRestaurantOrders } = usePlatformStore();

  const [now, setNow] = useState<Date>(() => new Date());
  const [pauseModalOpen, setPauseModalOpen] = useState(false);
  const [confirmPauseOpen, setConfirmPauseOpen] = useState(false);
  const [confirmResumeOpen, setConfirmResumeOpen] = useState(false);

  const [durationMinutes, setDurationMinutes] = useState<PauseDurationMinutes>(30);
  const [reason, setReason] = useState<PauseReason>('Kitchen Overload');
  const [customNote, setCustomNote] = useState('');

  const isPauseFlagSet = Boolean(restaurant.orderPause?.isPaused);

  useEffect(() => {
    if (!isPauseFlagSet) return;
    const timer = setInterval(() => {
      const current = new Date();
      setNow(current);
      const status = evaluateOrderPauseStatus(restaurant, current);
      if (status.expired) {
        resumeRestaurantOrders(restaurant.id);
        const eligibility = canRestaurantAcceptOrders(
          { ...restaurant, orderPause: undefined },
          orders,
          current
        );
        if (eligibility.allowed) {
          toast.success('Order pause expired — now accepting new orders.');
        } else {
          toast.info(`Order pause expired, but ${eligibility.reason}`);
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isPauseFlagSet, restaurant, orders, resumeRestaurantOrders]);

  const pauseStatus = evaluateOrderPauseStatus(restaurant, now);

  const handleConfirmPause = () => {
    const res = pauseRestaurantOrders(restaurant.id, {
      durationMinutes,
      reason,
      customNote,
    });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
    setConfirmPauseOpen(false);
    setPauseModalOpen(false);
  };

  const handleConfirmResume = () => {
    const res = resumeRestaurantOrders(restaurant.id);
    if (res.ok) {
      const eligibility = canRestaurantAcceptOrders(
        { ...restaurant, orderPause: undefined },
        orders,
        new Date()
      );
      if (eligibility.allowed) {
        toast.success(res.message);
      } else {
        toast.warning(`Pause cleared, note: ${eligibility.reason}`);
      }
    } else {
      toast.error(res.message);
    }
    setConfirmResumeOpen(false);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
            pauseStatus.isPaused
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
              : 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              pauseStatus.isPaused ? 'bg-rose-600' : 'bg-[#16A34A]'
            }`}
          />
          {pauseStatus.statusLabel}
          {pauseStatus.isPaused && pauseStatus.countdownLabel && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
              • <Clock className="h-3 w-3" /> {pauseStatus.countdownLabel}
            </span>
          )}
        </span>

        {pauseStatus.isPaused ? (
          <button
            type="button"
            onClick={() => setConfirmResumeOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <PlayCircle className="h-3.5 w-3.5" /> Resume Orders
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setPauseModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <PauseCircle className="h-3.5 w-3.5" /> Pause Orders
          </button>
        )}
      </div>

      {/* Pause Configuration Modal */}
      <Modal
        open={pauseModalOpen}
        onClose={() => setPauseModalOpen(false)}
        title="Pause Order Acceptance"
        subtitle="New incoming orders are blocked while existing accepted orders continue normally."
      >
        <div className="space-y-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Pause Duration</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAUSE_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    durationMinutes === mins
                      ? 'bg-[#F97316] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {mins} mins
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDurationMinutes(null)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  durationMinutes === null
                    ? 'bg-[#0F172A] text-white dark:bg-[#F97316]'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Until Manually Resumed
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">Reason</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {PAUSE_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                    reason === r
                      ? 'border-2 border-[#F97316] bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
                      : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <input
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="Optional note (e.g. Clearing rush queue)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />

          <button
            type="button"
            onClick={() => setConfirmPauseOpen(true)}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
          >
            Continue to Pause Orders
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmPauseOpen}
        onClose={() => setConfirmPauseOpen(false)}
        onConfirm={handleConfirmPause}
        title="Confirm Pause Order Acceptance"
        description={
          durationMinutes !== null
            ? `Pause new orders for ${durationMinutes} minutes due to ${reason}? Existing accepted orders will continue normally.`
            : `Pause new orders until manually resumed due to ${reason}? Existing accepted orders will continue normally.`
        }
        confirmLabel="Pause Orders"
        variant="danger"
      />

      <ConfirmDialog
        open={confirmResumeOpen}
        onClose={() => setConfirmResumeOpen(false)}
        onConfirm={handleConfirmResume}
        title="Resume Order Acceptance?"
        description="Your restaurant will resume accepting new orders immediately, subject to operating hours and daily capacity limits."
        confirmLabel="Resume Orders"
        variant="primary"
      />
    </>
  );
}
