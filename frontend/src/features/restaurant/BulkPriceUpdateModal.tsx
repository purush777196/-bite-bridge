'use client';

import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, IndianRupee, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import type { FoodItem } from '@/types';
import { formatCurrency } from '@/utils';

type Direction = 'increase' | 'decrease';
type AdjustmentMode = 'fixed' | 'percentage';

function BulkPriceForm({
  items,
  onConfirm,
  onClose,
}: {
  items: FoodItem[];
  onConfirm: (updates: { id: string; price: number }[]) => void;
  onClose: () => void;
}) {
  const [direction, setDirection] = useState<Direction>('increase');
  const [mode, setMode] = useState<AdjustmentMode>('percentage');
  const [amountInput, setAmountInput] = useState<string>('10');

  const numericAmount = Number(amountInput);
  const isAmountValid = amountInput.trim() !== '' && Number.isFinite(numericAmount) && numericAmount > 0;

  const previews = useMemo(() => {
    return items.map((item) => {
      if (!isAmountValid) {
        return { item, nextPrice: item.price, isValid: false };
      }
      const delta = mode === 'fixed' ? numericAmount : (item.price * numericAmount) / 100;
      const rawNext = direction === 'increase' ? item.price + delta : item.price - delta;
      const roundedNext = Math.round(rawNext);
      return {
        item,
        nextPrice: roundedNext,
        isValid: Number.isFinite(roundedNext) && roundedNext > 0,
      };
    });
  }, [items, direction, mode, numericAmount, isAmountValid]);

  const invalidCount = previews.filter((p) => !p.isValid).length;
  const validationMessage = !isAmountValid
    ? 'Enter a positive number greater than 0.'
    : mode === 'percentage' && direction === 'decrease' && numericAmount >= 100
    ? 'Percentage decrease must be less than 100%.'
    : invalidCount > 0
    ? `${invalidCount} item(s) would drop to ₹0 or below. Reduce the decrease amount.`
    : null;

  const handleConfirm = () => {
    if (validationMessage) {
      toast.error(validationMessage);
      return;
    }
    onConfirm(previews.map((p) => ({ id: p.item.id, price: p.nextPrice })));
    onClose();
  };

  return (
    <div className="space-y-5">
      {/* Direction & Mode */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Action
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('increase')}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                direction === 'increase'
                  ? 'border-[#16A34A] bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Increase
            </button>
            <button
              type="button"
              onClick={() => setDirection('decrease')}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                direction === 'decrease'
                  ? 'border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-500/15'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <ArrowDownRight className="h-3.5 w-3.5" /> Decrease
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Adjustment Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('percentage')}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                mode === 'percentage'
                  ? 'border-[#F97316] bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Percent className="h-3.5 w-3.5" /> Percentage
            </button>
            <button
              type="button"
              onClick={() => setMode('fixed')}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                mode === 'fixed'
                  ? 'border-[#F97316] bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <IndianRupee className="h-3.5 w-3.5" /> Fixed (₹)
            </button>
          </div>
        </div>
      </div>

      {/* Amount Input */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
          {mode === 'percentage' ? 'Percentage (%)' : 'Amount (INR ₹)'}
        </label>
        <input
          type="number"
          min={1}
          step="any"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          placeholder={mode === 'percentage' ? 'e.g. 10' : 'e.g. 25'}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </div>

      {/* Price Preview Table */}
      <div className="overflow-hidden rounded-2xl border border-orange-100 dark:border-slate-800">
        <div className="bg-orange-50/70 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          Price Preview ({items.length} item{items.length === 1 ? '' : 's'})
        </div>
        <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {previews.map(({ item, nextPrice, isValid }) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
              <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
              <div className="flex shrink-0 items-center gap-2 font-mono">
                <span className="text-slate-400 line-through">{formatCurrency(item.price)}</span>
                <span className="text-slate-400">→</span>
                <span
                  className={`font-bold ${
                    !isValid
                      ? 'text-rose-600'
                      : nextPrice > item.price
                      ? 'text-[#16A34A]'
                      : nextPrice < item.price
                      ? 'text-[#F97316]'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {formatCurrency(nextPrice)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {validationMessage && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
          {validationMessage}
        </p>
      )}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={Boolean(validationMessage)}
          onClick={handleConfirm}
          className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Confirm Bulk Update
        </button>
      </div>
    </div>
  );
}

export function BulkPriceUpdateModal({
  items,
  open,
  onClose,
  onConfirm,
}: {
  items: FoodItem[];
  open: boolean;
  onClose: () => void;
  onConfirm: (updates: { id: string; price: number }[]) => void;
}) {
  if (!open || items.length === 0) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bulk Update Menu Prices"
      subtitle="Review original and updated INR prices before saving."
      maxWidth="md"
    >
      <BulkPriceForm key={items.map((i) => i.id).join(',')} items={items} onConfirm={onConfirm} onClose={onClose} />
    </Modal>
  );
}
