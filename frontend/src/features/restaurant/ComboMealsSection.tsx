'use client';

import { useMemo, useState } from 'react';
import { Edit3, Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/States';
import { usePlatformStore } from '@/stores/platformStore';
import type { ComboMeal, ComboMealItem, FoodItem } from '@/types';
import { formatCurrency } from '@/utils';

const DEFAULT_COMBO_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80';

interface ComboMealsSectionProps {
  restaurantId: string;
  menuItems: FoodItem[];
}

export function ComboMealsSection({ restaurantId, menuItems }: ComboMealsSectionProps) {
  const { comboMeals, addComboMeal, updateComboMeal, deleteComboMeal, toggleComboMealStatus } =
    usePlatformStore();

  const restaurantCombos = useMemo(
    () => comboMeals.filter((c) => c.restaurantId === restaurantId),
    [comboMeals, restaurantId]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<ComboMeal | null>(null);
  const [form, setForm] = useState<{
    name: string;
    description: string;
    image: string;
    sellingPrice: string;
    status: 'active' | 'inactive';
    items: ComboMealItem[];
  }>({
    name: '',
    description: '',
    image: DEFAULT_COMBO_IMAGE,
    sellingPrice: '499',
    status: 'active',
    items: [],
  });

  const itemById = useMemo(() => {
    const map = new Map<string, FoodItem>();
    menuItems.forEach((m) => map.set(m.id, m));
    return map;
  }, [menuItems]);

  const formOriginalPrice = useMemo(
    () =>
      form.items.reduce((sum, ci) => {
        const item = itemById.get(ci.foodItemId);
        return sum + (item ? item.price * ci.quantity : 0);
      }, 0),
    [form.items, itemById]
  );

  const numericSellingPrice = Number(form.sellingPrice);
  const formSavings =
    Number.isFinite(numericSellingPrice) && numericSellingPrice > 0
      ? Math.max(0, formOriginalPrice - numericSellingPrice)
      : 0;
  const formDiscountPct =
    formOriginalPrice > 0 && Number.isFinite(numericSellingPrice) && numericSellingPrice > 0
      ? Math.max(0, Math.round(((formOriginalPrice - numericSellingPrice) / formOriginalPrice) * 100))
      : 0;

  const openCreateModal = () => {
    setEditingCombo(null);
    setForm({
      name: '',
      description: '',
      image: DEFAULT_COMBO_IMAGE,
      sellingPrice: '',
      status: 'active',
      items: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (combo: ComboMeal) => {
    setEditingCombo(combo);
    setForm({
      name: combo.name,
      description: combo.description,
      image: combo.image,
      sellingPrice: String(combo.sellingPrice),
      status: combo.status,
      items: combo.items.map((ci) => ({ ...ci })),
    });
    setModalOpen(true);
  };

  const toggleSelectedFoodItem = (foodItemId: string) => {
    const exists = form.items.some((ci) => ci.foodItemId === foodItemId);
    if (exists) {
      setForm({ ...form, items: form.items.filter((ci) => ci.foodItemId !== foodItemId) });
    } else {
      setForm({ ...form, items: [...form.items, { foodItemId, quantity: 1 }] });
    }
  };

  const updateItemQty = (foodItemId: string, nextQty: number) => {
    const clamped = Math.max(1, Math.min(20, Math.round(nextQty || 1)));
    setForm({
      ...form,
      items: form.items.map((ci) => (ci.foodItemId === foodItemId ? { ...ci, quantity: clamped } : ci)),
    });
  };

  const handleSave = () => {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error('Please enter a combo meal name.');
      return;
    }
    if (form.items.length < 2) {
      toast.error('Select at least 2 existing menu items to create a combo.');
      return;
    }
    const unavailableItem = form.items
      .map((ci) => itemById.get(ci.foodItemId))
      .find((item) => !item || !item.isAvailable);
    if (form.status === 'active' && unavailableItem) {
      toast.error(`Unavailable item "${unavailableItem.name}" cannot be included in an active combo.`);
      return;
    }
    if (form.status === 'active' && form.items.some((ci) => !itemById.get(ci.foodItemId))) {
      toast.error('Remove missing menu items before activating this combo.');
      return;
    }

    const selling = Number(form.sellingPrice);
    if (!Number.isFinite(selling) || selling <= 0) {
      toast.error('Combo selling price must be greater than ₹0.');
      return;
    }
    if (selling > formOriginalPrice) {
      toast.error(
        `Combo selling price (${formatCurrency(selling)}) cannot exceed combined price (${formatCurrency(formOriginalPrice)}).`
      );
      return;
    }

    const payload = {
      name: trimmedName,
      description: form.description.trim() || 'Curated multi-dish value combo.',
      image: form.image.trim() || DEFAULT_COMBO_IMAGE,
      items: form.items,
      sellingPrice: Math.round(selling),
      status: form.status,
    };

    const res = editingCombo
      ? updateComboMeal(editingCombo.id, payload)
      : addComboMeal({ ...payload, restaurantId });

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
            <Layers className="h-5 w-5 text-[#F97316]" /> Combo Meals ({restaurantCombos.length})
          </h2>
          <p className="text-xs text-slate-500">
            Bundle multiple dishes at a discounted selling price with automatic savings calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#F97316]"
        >
          <Plus className="h-4 w-4" /> Create Combo Meal
        </button>
      </div>

      {restaurantCombos.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No combo meals yet"
          description="Create multi-dish meal combos to boost average order value and highlight bundle savings."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {restaurantCombos.map((combo) => {
            const combinedOriginal = combo.items.reduce((sum, ci) => {
              const found = itemById.get(ci.foodItemId);
              return sum + (found ? found.price * ci.quantity : 0);
            }, 0);
            const savings = Math.max(0, combinedOriginal - combo.sellingPrice);
            const discountPct =
              combinedOriginal > 0 ? Math.max(0, Math.round((savings / combinedOriginal) * 100)) : 0;
            const hasUnavailable = combo.items.some((ci) => {
              const found = itemById.get(ci.foodItemId);
              return !found || !found.isAvailable;
            });

            return (
              <div
                key={combo.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <img
                      src={combo.image}
                      alt={combo.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-sm font-bold">{combo.name}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            combo.status === 'active'
                              ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {combo.status}
                        </span>
                        {discountPct > 0 && (
                          <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#F97316]">
                            {discountPct}% OFF
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">{combo.description}</p>
                      <div className="mt-2 flex flex-wrap items-baseline gap-2 text-xs">
                        <span className="font-heading text-sm font-extrabold text-[#F97316]">
                          {formatCurrency(combo.sellingPrice)}
                        </span>
                        {combinedOriginal > 0 && (
                          <span className="text-slate-400 line-through">
                            {formatCurrency(combinedOriginal)}
                          </span>
                        )}
                        {savings > 0 && (
                          <span className="font-semibold text-[#16A34A]">
                            Save {formatCurrency(savings)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleComboMealStatus(combo.id);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.message);
                      }}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                        combo.status === 'active'
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {combo.status === 'active' ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(combo)}
                      aria-label={`Edit combo ${combo.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteComboMeal(combo.id);
                        toast.success(`Deleted combo "${combo.name}"`);
                      }}
                      aria-label={`Delete combo ${combo.name}`}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                  {combo.items.map((ci) => {
                    const item = itemById.get(ci.foodItemId);
                    const unavailable = !item || !item.isAvailable;
                    return (
                      <span
                        key={ci.foodItemId}
                        className={`rounded-lg px-2 py-0.5 font-medium ${
                          unavailable
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {ci.quantity}x {item ? item.name : 'Removed item'}
                        {unavailable ? ' (Unavailable)' : ''}
                      </span>
                    );
                  })}
                  {hasUnavailable && (
                    <span className="text-[11px] font-semibold text-rose-600">
                      • Unavailable items block activation
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCombo ? 'Edit Combo Meal' : 'Create Combo Meal'}
      >
        <div className="space-y-3 text-sm">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Combo name (e.g. Royal Mughlai Feast)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Combo description"
            rows={2}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="Combo image URL"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />

          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Select Menu Items & Quantities ({form.items.length} selected)
            </p>
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {menuItems.map((item) => {
                const selectedEntry = form.items.find((ci) => ci.foodItemId === item.id);
                const isSelected = Boolean(selectedEntry);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectedFoodItem(item.id)}
                        className="accent-[#F97316]"
                      />
                      <span className="font-semibold">{item.name}</span>
                      <span className="text-slate-500">({formatCurrency(item.price)})</span>
                      {!item.isAvailable && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                          Unavailable
                        </span>
                      )}
                    </label>
                    {isSelected && selectedEntry && (
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-slate-500">Qty</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={selectedEntry.quantity}
                          onChange={(e) => updateItemQty(item.id, Number(e.target.value))}
                          className="w-14 rounded-lg border border-slate-200 px-2 py-0.5 text-center text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Selling Price (₹)</label>
              <input
                type="number"
                min={1}
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                placeholder="e.g. 599"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'active' | 'inactive' })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/60">
            <div>
              <p className="text-slate-500">Original Combined</p>
              <p className="font-heading text-sm font-bold">{formatCurrency(formOriginalPrice)}</p>
            </div>
            <div>
              <p className="text-slate-500">Combo Savings</p>
              <p className="font-heading text-sm font-bold text-[#16A34A]">
                {formatCurrency(formSavings)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Discount</p>
              <p className="font-heading text-sm font-bold text-[#F97316]">{formDiscountPct}% OFF</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            {editingCombo ? 'Save Combo Changes' : 'Create Combo Meal'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
