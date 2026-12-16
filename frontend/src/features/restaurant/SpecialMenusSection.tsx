'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Clock, Edit3, Moon, Plus, Power, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/States';
import { ALL_WEEKDAYS } from './MenuScheduleModal';
import { usePlatformStore } from '@/stores/platformStore';
import type { FoodItem, SpecialMenu, SpecialMenuType, Weekday } from '@/types';

const MENU_TYPE_PRESETS: Record<
  SpecialMenuType,
  { startTime: string; endTime: string; defaultName: string }
> = {
  Breakfast: { startTime: '07:00', endTime: '11:00', defaultName: 'Breakfast Special' },
  Lunch: { startTime: '12:00', endTime: '15:30', defaultName: 'Lunch Express Menu' },
  'Evening Snacks': { startTime: '16:00', endTime: '19:00', defaultName: 'Evening Chai & Snacks' },
  Dinner: { startTime: '19:00', endTime: '23:30', defaultName: 'Dinner Chef Specials' },
  Custom: { startTime: '22:00', endTime: '02:00', defaultName: 'Custom Special Menu' },
};

const MENU_TYPES: SpecialMenuType[] = [
  'Breakfast',
  'Lunch',
  'Evening Snacks',
  'Dinner',
  'Custom',
];

const JS_DAY_TO_WEEKDAY: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export type ComputedSpecialMenuStatus = 'Active' | 'Upcoming' | 'Inactive';

export function evaluateSpecialMenuStatus(
  menu: SpecialMenu,
  now: Date
): { status: ComputedSpecialMenuStatus; detail: string; isOvernight: boolean } {
  const startMins = toMinutes(menu.startTime);
  const endMins = toMinutes(menu.endTime);
  const isOvernight = endMins < startMins;

  if (!menu.isEnabled) {
    return { status: 'Inactive', detail: 'Manually disabled', isOvernight };
  }
  if (menu.days.length === 0) {
    return { status: 'Inactive', detail: 'No active days', isOvernight };
  }

  const todayIdx = now.getDay();
  const today = JS_DAY_TO_WEEKDAY[todayIdx];
  const prevDay = JS_DAY_TO_WEEKDAY[(todayIdx + 6) % 7];
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const isActiveNow = isOvernight
    ? (menu.days.includes(today) && nowMins >= startMins) ||
      (menu.days.includes(prevDay) && nowMins < endMins)
    : menu.days.includes(today) && nowMins >= startMins && nowMins < endMins;

  if (isActiveNow) {
    return {
      status: 'Active',
      detail: `Live until ${menu.endTime}${isOvernight ? ' (overnight)' : ''}`,
      isOvernight,
    };
  }

  // Check if starts later today or find next scheduled weekday
  if (menu.days.includes(today) && nowMins < startMins) {
    return {
      status: 'Upcoming',
      detail: `Starts today at ${menu.startTime}`,
      isOvernight,
    };
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const candidateDay = JS_DAY_TO_WEEKDAY[(todayIdx + offset) % 7];
    if (menu.days.includes(candidateDay)) {
      return {
        status: 'Upcoming',
        detail: `Next: ${offset === 1 ? 'Tomorrow' : candidateDay} at ${menu.startTime}`,
        isOvernight,
      };
    }
  }

  return { status: 'Inactive', detail: 'Outside schedule', isOvernight };
}

interface SpecialMenusSectionProps {
  restaurantId: string;
  menuItems: FoodItem[];
}

export function SpecialMenusSection({ restaurantId, menuItems }: SpecialMenusSectionProps) {
  const {
    specialMenus,
    addSpecialMenu,
    updateSpecialMenu,
    deleteSpecialMenu,
    toggleSpecialMenuEnabled,
  } = usePlatformStore();

  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const restaurantMenus = useMemo(
    () => (specialMenus ?? []).filter((m) => m.restaurantId === restaurantId),
    [specialMenus, restaurantId]
  );

  const itemNameMap = useMemo(() => {
    const map = new Map<string, FoodItem>();
    menuItems.forEach((m) => map.set(m.id, m));
    return map;
  }, [menuItems]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<SpecialMenu | null>(null);
  const [form, setForm] = useState<{
    name: string;
    menuType: SpecialMenuType;
    description: string;
    foodItemIds: string[];
    days: Weekday[];
    startTime: string;
    endTime: string;
    isEnabled: boolean;
  }>({
    name: MENU_TYPE_PRESETS.Breakfast.defaultName,
    menuType: 'Breakfast',
    description: '',
    foodItemIds: [],
    days: [...ALL_WEEKDAYS],
    startTime: '07:00',
    endTime: '11:00',
    isEnabled: true,
  });

  const openCreateModal = () => {
    setEditingMenu(null);
    setForm({
      name: MENU_TYPE_PRESETS.Breakfast.defaultName,
      menuType: 'Breakfast',
      description: '',
      foodItemIds: [],
      days: [...ALL_WEEKDAYS],
      startTime: MENU_TYPE_PRESETS.Breakfast.startTime,
      endTime: MENU_TYPE_PRESETS.Breakfast.endTime,
      isEnabled: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (menu: SpecialMenu) => {
    setEditingMenu(menu);
    setForm({
      name: menu.name,
      menuType: menu.menuType,
      description: menu.description ?? '',
      foodItemIds: [...menu.foodItemIds],
      days: [...menu.days],
      startTime: menu.startTime,
      endTime: menu.endTime,
      isEnabled: menu.isEnabled,
    });
    setModalOpen(true);
  };

  const handleSelectMenuType = (menuType: SpecialMenuType) => {
    const preset = MENU_TYPE_PRESETS[menuType];
    setForm((prev) => ({
      ...prev,
      menuType,
      name: !editingMenu && (!prev.name.trim() || Object.values(MENU_TYPE_PRESETS).some((p) => p.defaultName === prev.name))
        ? preset.defaultName
        : prev.name,
      startTime: preset.startTime,
      endTime: preset.endTime,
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

  const toggleFoodItem = (foodItemId: string) => {
    setForm((prev) => ({
      ...prev,
      foodItemIds: prev.foodItemIds.includes(foodItemId)
        ? prev.foodItemIds.filter((id) => id !== foodItemId)
        : [...prev.foodItemIds, foodItemId],
    }));
  };

  const handleSave = () => {
    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!form.name.trim()) {
      toast.error('Please enter a special menu name.');
      return;
    }
    if (form.foodItemIds.length === 0) {
      toast.error('Select at least 1 menu item for this special menu.');
      return;
    }
    if (form.days.length === 0) {
      toast.error('Select at least 1 applicable weekday.');
      return;
    }
    if (!timeRe.test(form.startTime) || !timeRe.test(form.endTime)) {
      toast.error('Enter valid start and end times (HH:mm).');
      return;
    }
    if (form.startTime === form.endTime) {
      toast.error('Start time and end time cannot be the same.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      menuType: form.menuType,
      description: form.description.trim() || undefined,
      foodItemIds: form.foodItemIds,
      days: form.days,
      startTime: form.startTime,
      endTime: form.endTime,
      isEnabled: form.isEnabled,
    };

    const res = editingMenu
      ? updateSpecialMenu(editingMenu.id, payload)
      : addSpecialMenu({ ...payload, restaurantId });

    if (res.ok) {
      toast.success(res.message);
      setModalOpen(false);
    } else {
      toast.error(res.message);
    }
  };

  const localTimeLabel = `${JS_DAY_TO_WEEKDAY[now.getDay()]} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-4 border-t border-orange-100 pt-6 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <CalendarClock className="h-5 w-5 text-[#F97316]" /> Special Time-Based Menus ({restaurantMenus.length})
          </h2>
          <p className="text-xs text-slate-500">
            Schedule Breakfast, Lunch, Evening Snacks, Dinner, or Custom menus • Restaurant local time:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{localTimeLabel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#F97316]"
        >
          <Plus className="h-4 w-4" /> Create Special Menu
        </button>
      </div>

      {restaurantMenus.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No special menus configured"
          description="Create Breakfast, Lunch, Evening Snacks, Dinner, or Custom menus with scheduled hours."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {restaurantMenus.map((menu) => {
            const evalResult = evaluateSpecialMenuStatus(menu, now);
            const badgeStyle =
              evalResult.status === 'Active'
                ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
                : evalResult.status === 'Upcoming'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

            return (
              <div
                key={menu.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-bold">{menu.name}</h3>
                      <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#F97316]">
                        {menu.menuType}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                        {evalResult.status}
                      </span>
                      {evalResult.isOvernight && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          <Moon className="h-2.5 w-2.5" /> Overnight
                        </span>
                      )}
                    </div>
                    {menu.description && (
                      <p className="mt-1 text-xs text-slate-500">{menu.description}</p>
                    )}
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-[#F97316]" />
                      {menu.days.length === 7 ? 'Every day' : menu.days.join(', ')} • {menu.startTime} –{' '}
                      {menu.endTime}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{evalResult.detail}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleSpecialMenuEnabled(menu.id);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.message);
                      }}
                      aria-label={menu.isEnabled ? `Disable ${menu.name}` : `Enable ${menu.name}`}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                        menu.isEnabled
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {menu.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(menu)}
                      aria-label={`Edit special menu ${menu.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteSpecialMenu(menu.id);
                        toast.success(`Deleted special menu "${menu.name}"`);
                      }}
                      aria-label={`Delete special menu ${menu.name}`}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                  {menu.foodItemIds.map((id) => {
                    const item = itemNameMap.get(id);
                    return (
                      <span
                        key={id}
                        className="rounded-lg bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {item ? item.name : 'Removed item'}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMenu ? 'Edit Special Menu' : 'Create Special Menu'}
      >
        <div className="space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Menu Category</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MENU_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleSelectMenuType(t)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    form.menuType === t
                      ? 'bg-[#F97316] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Special menu name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional description"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />

          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Applicable Weekdays
              </p>
              <div className="flex gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, days: [...ALL_WEEKDAYS] })}
                  className="text-[#F97316] hover:underline"
                >
                  Every Day
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] })}
                  className="text-[#F97316] hover:underline"
                >
                  Weekdays
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, days: ['Sat', 'Sun'] })}
                  className="text-[#F97316] hover:underline"
                >
                  Weekends
                </button>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ALL_WEEKDAYS.map((day) => {
                const active = form.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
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
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">End Time</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            {form.startTime && form.endTime && form.endTime < form.startTime && (
              <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                <Moon className="h-3 w-3" /> Overnight schedule detected ({form.startTime} through {form.endTime} next day).
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Select Menu Items ({form.foodItemIds.length} selected)
            </p>
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {menuItems.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs dark:border-slate-800"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={form.foodItemIds.includes(item.id)}
                      onChange={() => toggleFoodItem(item.id)}
                      className="accent-[#F97316]"
                    />
                    {item.name}
                  </span>
                  <span className="text-slate-500">₹{item.price}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.isEnabled}
              onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })}
              className="accent-[#16A34A]"
            />
            Enable this special menu immediately
          </label>

          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            {editingMenu ? 'Save Special Menu' : 'Create Special Menu'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
