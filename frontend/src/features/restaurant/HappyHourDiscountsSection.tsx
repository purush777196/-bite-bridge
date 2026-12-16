'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock, Edit3, Percent, Plus, Power, Sparkles, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/States';
import { ALL_WEEKDAYS } from './MenuScheduleModal';
import { usePlatformStore } from '@/stores/platformStore';
import type {
  FoodCategory,
  FoodItem,
  HappyHourDiscount,
  HappyHourDiscountType,
  HappyHourTargetType,
  Weekday,
} from '@/types';
import { formatCurrency } from '@/utils';
import {
  calculateDiscountedPrice,
  evaluateHappyHourStatus,
  resolveTargetedFoodItems,
  validateHappyHourDiscount,
} from '@/utils/happyHourDiscounts';

interface HappyHourDiscountsSectionProps {
  restaurantId: string;
  menuItems: FoodItem[];
  categories: FoodCategory[];
}

export function HappyHourDiscountsSection({
  restaurantId,
  menuItems,
  categories,
}: HappyHourDiscountsSectionProps) {
  const {
    happyHourDiscounts,
    addHappyHourDiscount,
    updateHappyHourDiscount,
    deleteHappyHourDiscount,
    toggleHappyHourDiscountEnabled,
  } = usePlatformStore();

  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const restaurantDiscounts = useMemo(
    () => (happyHourDiscounts ?? []).filter((d) => d.restaurantId === restaurantId),
    [happyHourDiscounts, restaurantId]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<HappyHourDiscount | null>(null);
  const [form, setForm] = useState<{
    name: string;
    description: string;
    targetType: HappyHourTargetType;
    targetIds: string[];
    discountType: HappyHourDiscountType;
    discountValue: string;
    days: Weekday[];
    startTime: string;
    endTime: string;
    isEnabled: boolean;
  }>({
    name: '',
    description: '',
    targetType: 'items',
    targetIds: [],
    discountType: 'percentage',
    discountValue: '20',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    startTime: '15:00',
    endTime: '18:00',
    isEnabled: true,
  });

  const openCreateModal = () => {
    setEditingDiscount(null);
    setForm({
      name: '',
      description: '',
      targetType: 'items',
      targetIds: [],
      discountType: 'percentage',
      discountValue: '20',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '15:00',
      endTime: '18:00',
      isEnabled: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (discount: HappyHourDiscount) => {
    setEditingDiscount(discount);
    setForm({
      name: discount.name,
      description: discount.description ?? '',
      targetType: discount.targetType,
      targetIds: [...discount.targetIds],
      discountType: discount.discountType,
      discountValue: String(discount.discountValue),
      days: [...discount.days],
      startTime: discount.startTime,
      endTime: discount.endTime,
      isEnabled: discount.isEnabled,
    });
    setModalOpen(true);
  };

  const toggleTarget = (id: string) => {
    setForm((prev) => ({
      ...prev,
      targetIds: prev.targetIds.includes(id)
        ? prev.targetIds.filter((tid) => tid !== id)
        : [...prev.targetIds, id],
    }));
  };

  const toggleDay = (day: Weekday) => {
    setForm((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : ALL_WEEKDAYS.filter((d) => d === day || prev.days.includes(d)),
    }));
  };

  const formTargetedItems = useMemo(
    () =>
      resolveTargetedFoodItems(
        { restaurantId, targetType: form.targetType, targetIds: form.targetIds },
        menuItems
      ),
    [restaurantId, form.targetType, form.targetIds, menuItems]
  );

  const numericValue = Number(form.discountValue);

  const handleSave = () => {
    const candidate = {
      id: editingDiscount?.id,
      restaurantId,
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      targetType: form.targetType,
      targetIds: form.targetIds,
      discountType: form.discountType,
      discountValue: numericValue,
      days: form.days,
      startTime: form.startTime,
      endTime: form.endTime,
      isEnabled: form.isEnabled,
    };

    const err = validateHappyHourDiscount(candidate, happyHourDiscounts ?? [], menuItems);
    if (err) {
      toast.error(err);
      return;
    }

    const res = editingDiscount
      ? updateHappyHourDiscount(editingDiscount.id, candidate)
      : addHappyHourDiscount(candidate);

    if (res.ok) {
      toast.success(res.message);
      setModalOpen(false);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-4 border-t border-orange-100 pt-6 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Percent className="h-5 w-5 text-[#F97316]" /> Happy Hour Discounts ({restaurantDiscounts.length})
          </h2>
          <p className="text-xs text-slate-500">
            Schedule time-windowed percentage or fixed discounts without altering original menu prices.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#F97316]"
        >
          <Plus className="h-4 w-4" /> Create Happy Hour
        </button>
      </div>

      {restaurantDiscounts.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No Happy Hour discounts yet"
          description="Create scheduled Happy Hour discounts for off-peak windows on selected dishes or categories."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {restaurantDiscounts.map((discount) => {
            const evalResult = evaluateHappyHourStatus(discount, now);
            const affectedItems = resolveTargetedFoodItems(discount, menuItems);
            const badgeStyle =
              evalResult.status === 'Active'
                ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
                : evalResult.status === 'Upcoming'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : evalResult.status === 'Expired'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

            return (
              <div
                key={discount.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-bold">{discount.name}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                        {evalResult.status}
                      </span>
                      <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#F97316]">
                        {discount.discountType === 'percentage'
                          ? `${discount.discountValue}% OFF`
                          : `${formatCurrency(discount.discountValue)} OFF`}
                      </span>
                    </div>
                    {discount.description && (
                      <p className="mt-1 text-xs text-slate-500">{discount.description}</p>
                    )}
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-[#F97316]" />
                      {discount.days.length === 7 ? 'Every day' : discount.days.join(', ')} •{' '}
                      {discount.startTime} – {discount.endTime}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{evalResult.detail}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleHappyHourDiscountEnabled(discount.id);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.message);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                        discount.isEnabled
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {discount.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(discount)}
                      aria-label={`Edit happy hour ${discount.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteHappyHourDiscount(discount.id);
                        toast.success(`Deleted Happy Hour "${discount.name}"`);
                      }}
                      aria-label={`Delete happy hour ${discount.name}`}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Price Breakdown Preview */}
                <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Tag className="h-3 w-3 text-[#F97316]" />
                    Applied to {affectedItems.length}{' '}
                    {discount.targetType === 'categories' ? 'dish(es) in selected categories' : 'selected dish(es)'}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {affectedItems.slice(0, 4).map((item) => {
                      const calc = calculateDiscountedPrice(
                        item.price,
                        discount.discountType,
                        discount.discountValue
                      );
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-800/60"
                        >
                          <span className="font-semibold">{item.name}: </span>
                          <span className="text-slate-400 line-through">
                            {formatCurrency(calc.originalPrice)}
                          </span>{' '}
                          <span className="font-bold text-[#F97316]">
                            {formatCurrency(calc.discountedPrice)}
                          </span>{' '}
                          <span className="font-semibold text-[#16A34A]">
                            (Save {formatCurrency(calc.savings)})
                          </span>
                        </div>
                      );
                    })}
                    {affectedItems.length > 4 && (
                      <span className="self-center text-[11px] font-medium text-slate-500">
                        +{affectedItems.length - 4} more item(s)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDiscount ? 'Edit Happy Hour Discount' : 'Create Happy Hour Discount'}
      >
        <div className="space-y-3 text-sm">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Schedule name (e.g. Afternoon Tea Happy Hour)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional description"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Discount Type</label>
              <select
                value={form.discountType}
                onChange={(e) =>
                  setForm({ ...form, discountType: e.target.value as HappyHourDiscountType })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">
                {form.discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
              </label>
              <input
                type="number"
                min={1}
                max={form.discountType === 'percentage' ? 99 : undefined}
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Target Scope
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, targetType: 'items', targetIds: [] })}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    form.targetType === 'items'
                      ? 'bg-[#F97316] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  Menu Items
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, targetType: 'categories', targetIds: [] })}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    form.targetType === 'categories'
                      ? 'bg-[#F97316] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  Categories
                </button>
              </div>
            </div>
            <div className="mt-2 max-h-36 space-y-1 overflow-y-auto pr-1">
              {form.targetType === 'items'
                ? menuItems.map((item) => {
                    const preview =
                      Number.isFinite(numericValue) && numericValue > 0
                        ? calculateDiscountedPrice(item.price, form.discountType, numericValue)
                        : null;
                    return (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <input
                            type="checkbox"
                            checked={form.targetIds.includes(item.id)}
                            onChange={() => toggleTarget(item.id)}
                            className="accent-[#F97316]"
                          />
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatCurrency(item.price)}
                          {preview && form.targetIds.includes(item.id)
                            ? ` → ${formatCurrency(preview.discountedPrice)}`
                            : ''}
                        </span>
                      </label>
                    );
                  })
                : categories.map((cat) => (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={form.targetIds.includes(cat.id)}
                          onChange={() => toggleTarget(cat.id)}
                          className="accent-[#F97316]"
                        />
                        {cat.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {menuItems.filter((m) => m.categoryId === cat.id).length} items
                      </span>
                    </label>
                  ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Schedule & Weekdays
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ALL_WEEKDAYS.map((day) => {
                const active = form.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      active
                        ? 'bg-[#0F172A] text-white dark:bg-[#F97316]'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-500">Start Time</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">End Time</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {formTargetedItems.length > 0 && Number.isFinite(numericValue) && numericValue > 0 && (
            <div className="rounded-xl bg-emerald-50/70 p-2.5 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
              Applies to <strong>{formTargetedItems.length}</strong> menu item(s). Original menu prices remain preserved.
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.isEnabled}
              onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
              className="accent-[#16A34A]"
            />
            Enable this Happy Hour discount
          </label>

          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            {editingDiscount ? 'Save Happy Hour Changes' : 'Save Happy Hour Discount'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
