'use client';

import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { toast } from 'sonner';
import type { FoodItem, SelectedCustomization } from '@/types';
import { usePlatformStore } from '@/stores/platformStore';
import { formatCurrency } from '@/utils';
import { Modal } from './Modal';
import { SafeImage } from './SafeImage';

function FoodItemModalContent({ item, onClose }: { item: FoodItem; onClose: () => void }) {
  const addToCart = usePlatformStore((s) => s.addToCart);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState<SelectedCustomization[]>(() =>
    (item.customizations ?? []).map((c) => ({
      customizationId: c.id,
      optionIds: c.options.filter((o) => o.isDefault).map((o) => o.id),
    }))
  );

  const toggleOption = (custId: string, optId: string, type: 'single' | 'multiple') => {
    setSelected((prev) => {
      const existing = prev.find((s) => s.customizationId === custId);
      if (!existing) {
        return [...prev, { customizationId: custId, optionIds: [optId] }];
      }
      if (type === 'single') {
        return prev.map((s) => (s.customizationId === custId ? { ...s, optionIds: [optId] } : s));
      }
      const has = existing.optionIds.includes(optId);
      const nextIds = has ? existing.optionIds.filter((id) => id !== optId) : [...existing.optionIds, optId];
      return prev.map((s) => (s.customizationId === custId ? { ...s, optionIds: nextIds } : s));
    });
  };

  const addonPrice = (item.customizations ?? []).reduce((sum, cust) => {
    const sel = selected.find((s) => s.customizationId === cust.id);
    if (!sel) return sum;
    return sum + cust.options.filter((o) => sel.optionIds.includes(o.id)).reduce((a, o) => a + o.price, 0);
  }, 0);

  const unitPrice = item.price + addonPrice;
  const total = unitPrice * quantity;

  const handleAdd = () => {
    const res = addToCart(item, quantity, selected, notes.trim() || undefined);
    if (res.ok) {
      toast.success(res.message);
      onClose();
    }
  };

  return (
    <div className="space-y-5">
      <div className="relative h-48 w-full overflow-hidden rounded-2xl">
        <SafeImage src={item.image} alt={item.name} className="h-full w-full" />
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold text-white shadow ${
            item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'
          }`}
        >
          {item.isVeg ? 'PURE VEG' : 'NON-VEG'}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-white">
          <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FACC15]" /> {item.rating}
        </span>
      </div>

      <div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="font-heading text-xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(item.price)}
          </span>
          {item.originalPrice && (
            <span className="text-sm text-slate-400 line-through">{formatCurrency(item.originalPrice)}</span>
          )}
          {item.calories && (
            <span className="rounded-lg bg-orange-50 px-2 py-0.5 text-xs font-medium text-[#F97316] dark:bg-orange-500/15">
              {item.calories} kcal
            </span>
          )}
        </div>
      </div>

      {(item.customizations ?? []).map((cust) => {
        const sel = selected.find((s) => s.customizationId === cust.id)?.optionIds ?? [];
        return (
          <div key={cust.id} className="rounded-xl border border-orange-100 p-3.5 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{cust.name}</p>
              <span className="text-[11px] font-medium text-slate-500">
                {cust.required ? 'Required' : 'Optional'} • {cust.type === 'single' ? 'Pick 1' : 'Multi-select'}
              </span>
            </div>
            <div className="space-y-2">
              {cust.options.map((opt) => {
                const checked = sel.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-orange-50/70 dark:hover:bg-slate-800"
                  >
                    <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                      <input
                        type={cust.type === 'single' ? 'radio' : 'checkbox'}
                        name={cust.id}
                        checked={checked}
                        onChange={() => toggleOption(cust.id, opt.id, cust.type)}
                        className="accent-[#F97316]"
                      />
                      {opt.name}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {opt.price > 0 ? `+${formatCurrency(opt.price)}` : 'Included'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Cooking Instructions (Optional)
        </label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Less spicy, no onions, extra tissues..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50/60 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-7 text-center text-sm font-bold text-slate-900 dark:text-white">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            aria-label="Increase quantity"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={!item.isAvailable}
          onClick={handleAdd}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingBag className="h-4 w-4" />
          {item.isAvailable ? `Add to Cart • ${formatCurrency(total)}` : 'Currently Unavailable'}
        </button>
      </div>
    </div>
  );
}

export function FoodItemModal({
  item,
  open,
  onClose,
}: {
  item: FoodItem | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <Modal open={open} onClose={onClose} title={item.name} subtitle={`Prepares in ~${item.preparationTime} mins`} maxWidth="md">
      <FoodItemModalContent key={item.id} item={item} onClose={onClose} />
    </Modal>
  );
}
