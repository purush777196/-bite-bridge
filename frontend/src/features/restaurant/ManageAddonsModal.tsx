'use client';

import { useState } from 'react';
import { Check, Edit3, Layers, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import type { CustomizationOption, FoodCustomization, FoodItem } from '@/types';
import { formatCurrency, generateId } from '@/utils';

const GROUP_PRESETS = ['Size', 'Toppings', 'Spice Level', 'Add-ons'] as const;

function ManageAddonsForm({
  item,
  onSave,
  onClose,
}: {
  item: FoodItem;
  onSave: (customizations: FoodCustomization[]) => void;
  onClose: () => void;
}) {
  const [groups, setGroups] = useState<FoodCustomization[]>(() =>
    (item.customizations ?? []).map((g) => ({
      ...g,
      options: g.options.map((o) => ({ ...o, isAvailable: o.isAvailable ?? true })),
    }))
  );

  // New group state
  const [groupName, setGroupName] = useState('Toppings');
  const [groupType, setGroupType] = useState<'single' | 'multiple'>('multiple');
  const [groupRequired, setGroupRequired] = useState(false);

  // Addon form per group
  const [addonInputs, setAddonInputs] = useState<Record<string, { name: string; price: string }>>({});
  const [editingAddon, setEditingAddon] = useState<{
    groupId: string;
    optionId: string;
    name: string;
    price: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAddGroup = () => {
    const trimmed = groupName.trim();
    if (!trimmed) {
      setError('Customization group name cannot be empty.');
      return;
    }
    setError(null);
    setGroups((prev) => [
      ...prev,
      {
        id: generateId('cust-'),
        name: trimmed,
        type: groupType,
        required: groupRequired,
        options: [],
      },
    ]);
    setGroupName('');
  };

  const handleDeleteGroup = (groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const toggleGroupRequired = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, required: !g.required } : g))
    );
  };

  const toggleGroupType = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, type: g.type === 'single' ? 'multiple' : 'single' } : g
      )
    );
  };

  const validateAddon = (name: string, priceStr: string): { ok: true; price: number; name: string } | { ok: false; message: string } => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, message: 'Addon name is required.' };
    const price = Number(priceStr === '' ? '0' : priceStr);
    if (!Number.isFinite(price) || price < 0) {
      return { ok: false, message: 'Addon price must be ₹0 or greater.' };
    }
    return { ok: true, name: trimmed, price: Math.round(price * 100) / 100 };
  };

  const handleAddAddon = (groupId: string) => {
    const draft = addonInputs[groupId] ?? { name: '', price: '0' };
    const check = validateAddon(draft.name, draft.price);
    if (!check.ok) {
      setError(check.message);
      toast.error(check.message);
      return;
    }
    setError(null);
    const newOpt: CustomizationOption = {
      id: generateId('opt-'),
      name: check.name,
      price: check.price,
      isAvailable: true,
    };
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, options: [...g.options, newOpt] } : g))
    );
    setAddonInputs((prev) => ({ ...prev, [groupId]: { name: '', price: '0' } }));
  };

  const handleSaveAddonEdit = () => {
    if (!editingAddon) return;
    const check = validateAddon(editingAddon.name, editingAddon.price);
    if (!check.ok) {
      setError(check.message);
      toast.error(check.message);
      return;
    }
    setError(null);
    setGroups((prev) =>
      prev.map((g) =>
        g.id === editingAddon.groupId
          ? {
              ...g,
              options: g.options.map((o) =>
                o.id === editingAddon.optionId ? { ...o, name: check.name, price: check.price } : o
              ),
            }
          : g
      )
    );
    setEditingAddon(null);
  };

  const handleDeleteAddon = (groupId: string, optionId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, options: g.options.filter((o) => o.id !== optionId) } : g
      )
    );
  };

  const toggleAddonAvailability = (groupId: string, optionId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: g.options.map((o) =>
                o.id === optionId ? { ...o, isAvailable: !(o.isAvailable ?? true) } : o
              ),
            }
          : g
      )
    );
  };

  const handleSubmit = () => {
    const emptyGroup = groups.find((g) => g.options.length === 0);
    if (emptyGroup) {
      const msg = `Add at least one addon option to "${emptyGroup.name}" or remove the empty group.`;
      setError(msg);
      toast.error(msg);
      return;
    }
    onSave(groups);
    onClose();
  };

  return (
    <div className="space-y-5">
      {/* Create Group */}
      <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            New Customization Group
          </span>
          <div className="flex flex-wrap gap-1.5">
            {GROUP_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGroupName(preset)}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs hover:text-[#F97316] dark:bg-slate-900 dark:text-slate-300"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-12">
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group name (e.g. Size, Toppings)"
            className="sm:col-span-5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={groupType}
            onChange={(e) => setGroupType(e.target.value as 'single' | 'multiple')}
            className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="single">Single Choice</option>
            <option value="multiple">Multi Select</option>
          </select>
          <label className="sm:col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
            <input
              type="checkbox"
              checked={groupRequired}
              onChange={(e) => setGroupRequired(e.target.checked)}
              className="accent-[#F97316]"
            />
            Required
          </label>
          <button
            type="button"
            onClick={handleAddGroup}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#0F172A] px-3 py-2 text-xs font-bold text-white hover:bg-[#F97316]"
          >
            <Plus className="h-3.5 w-3.5" /> Group
          </button>
        </div>
      </div>

      {/* Existing Groups */}
      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-orange-200 py-8 text-center text-xs text-slate-500 dark:border-slate-700">
          No customization groups yet. Add Size, Toppings, or Spice Level above.
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const draft = addonInputs[group.id] ?? { name: '', price: '0' };
            return (
              <div key={group.id} className="rounded-2xl border border-orange-100 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#F97316]" />
                    <h4 className="font-heading text-sm font-bold text-slate-900 dark:text-white">{group.name}</h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => toggleGroupRequired(group.id)}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        group.required
                          ? 'bg-orange-100 text-[#F97316] dark:bg-orange-500/20'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {group.required ? 'Required' : 'Optional'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleGroupType(group.id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      {group.type === 'single' ? 'Single Pick' : 'Multi Pick'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(group.id)}
                      aria-label={`Delete ${group.name} group`}
                      className="rounded-lg border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Addons List */}
                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const isEditing =
                      editingAddon?.groupId === group.id && editingAddon?.optionId === opt.id;
                    const available = opt.isAvailable ?? true;

                    if (isEditing) {
                      return (
                        <div key={opt.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-orange-50/70 p-2 dark:bg-slate-800">
                          <input
                            value={editingAddon.name}
                            onChange={(e) => setEditingAddon({ ...editingAddon, name: e.target.value })}
                            placeholder="Addon name"
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <input
                            type="number"
                            min={0}
                            value={editingAddon.price}
                            onChange={(e) => setEditingAddon({ ...editingAddon, price: e.target.value })}
                            placeholder="Price ₹"
                            className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={handleSaveAddonEdit}
                            aria-label="Save addon"
                            className="rounded-lg bg-[#16A34A] p-1.5 text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingAddon(null)}
                            aria-label="Cancel addon edit"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={opt.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <span className={`font-semibold ${available ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 line-through'}`}>
                            {opt.name}
                          </span>
                          <span className="ml-2 font-mono text-slate-500">
                            {opt.price > 0 ? `+${formatCurrency(opt.price)}` : 'Free'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleAddonAvailability(group.id, opt.id)}
                            className={`rounded-lg px-2 py-1 font-bold ${
                              available
                                ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                            }`}
                          >
                            {available ? 'Available' : 'Off'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingAddon({
                                groupId: group.id,
                                optionId: opt.id,
                                name: opt.name,
                                price: String(opt.price),
                              })
                            }
                            aria-label={`Edit ${opt.name}`}
                            className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddon(group.id, opt.id)}
                            aria-label={`Delete ${opt.name}`}
                            className="rounded-lg border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Addon Row */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    value={draft.name}
                    onChange={(e) =>
                      setAddonInputs((prev) => ({
                        ...prev,
                        [group.id]: { ...draft, name: e.target.value },
                      }))
                    }
                    placeholder="Addon name (e.g. Extra Cheese)"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="number"
                    min={0}
                    value={draft.price}
                    onChange={(e) =>
                      setAddonInputs((prev) => ({
                        ...prev,
                        [group.id]: { ...draft, price: e.target.value },
                      }))
                    }
                    placeholder="Price ₹"
                    className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddAddon(group.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Addon
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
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
          onClick={handleSubmit}
          className="rounded-xl bg-[#16A34A] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#15803D]"
        >
          Save Addons & Customizations
        </button>
      </div>
    </div>
  );
}

export function ManageAddonsModal({
  item,
  open,
  onClose,
  onSave,
}: {
  item: FoodItem | null;
  open: boolean;
  onClose: () => void;
  onSave: (itemId: string, customizations: FoodCustomization[]) => void;
}) {
  if (!open || !item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Manage Addons — ${item.name}`}
      subtitle="Configure size, toppings, spice levels, pricing, and required options."
      maxWidth="lg"
    >
      <ManageAddonsForm
        key={`${item.id}-${item.updatedAt}`}
        item={item}
        onSave={(customizations) => onSave(item.id, customizations)}
        onClose={onClose}
      />
    </Modal>
  );
}
