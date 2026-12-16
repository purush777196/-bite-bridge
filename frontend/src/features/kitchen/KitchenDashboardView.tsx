'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Edit3,
  Flame,
  Kanban,
  Package,
  Timer,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrdersBarChart } from '@/components/charts/Charts';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import { StaffShiftScheduleSection } from './StaffShiftScheduleSection';
import type { KitchenOrder, KitchenOrderStatus } from '@/types';

const PREP_STATS = [
  { label: '09:00', orders: 12 },
  { label: '12:00', orders: 38 },
  { label: '15:00', orders: 21 },
  { label: '19:00', orders: 46 },
  { label: '21:00', orders: 34 },
];

export function KitchenDashboardView() {
  const { user } = useAuthStore();
  const {
    kitchenOrders,
    orders,
    foodItems,
    inventory,
    kitchenUpdateOrderStatus,
    updateKitchenOrderPrepTime,
    updateKitchenOrderPriority,
    updateFoodPreparationTime,
    updateInventoryQuantity,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('board');
  const [priorityFilter, setPriorityFilter] = useState<'all' | KitchenOrder['priority']>('all');
  const [tick, setTick] = useState(() => Date.now());
  const [editingOrderPrep, setEditingOrderPrep] = useState<{ id: string; value: string } | null>(null);
  const [foodPrepDrafts, setFoodPrepDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDuration = (totalSec: number) => {
    const absSec = Math.max(0, Math.floor(Math.abs(totalSec)));
    const mins = Math.floor(absSec / 60);
    const secs = absSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getEstimatedMinutes = (ticket: KitchenOrder): number => {
    if (ticket.estimatedPrepMinutes && ticket.estimatedPrepMinutes >= 1) {
      return ticket.estimatedPrepMinutes;
    }
    const itemTimes = ticket.items.map(
      (it) => foodItems.find((f) => f.id === it.foodItemId)?.preparationTime ?? 15
    );
    return Math.min(180, Math.max(15, ...itemTimes));
  };

  const getTicketTiming = (ticket: KitchenOrder) => {
    const estMinutes = getEstimatedMinutes(ticket);
    if (!ticket.startedAt || ticket.status === 'completed' || ticket.status === 'ready') {
      return { estMinutes, elapsedSec: 0, remainingSec: estMinutes * 60, isExceeded: false };
    }
    const elapsedSec = Math.max(0, Math.floor((tick - new Date(ticket.startedAt).getTime()) / 1000));
    const remainingSec = estMinutes * 60 - elapsedSec;
    return {
      estMinutes,
      elapsedSec,
      remainingSec,
      isExceeded: remainingSec < 0,
    };
  };

  const pending = kitchenOrders.filter((k) => k.status === 'pending');
  const preparing = kitchenOrders.filter((k) => k.status === 'preparing');
  const ready = kitchenOrders.filter((k) => k.status === 'ready');
  const completed = kitchenOrders.filter((k) => k.status === 'completed');

  const delayedOrders = preparing.filter((k) => getTicketTiming(k).isExceeded);
  const activeTickets = kitchenOrders.filter((k) => k.status !== 'completed');
  const urgentCount = activeTickets.filter((k) => k.priority === 'urgent').length;

  const PRIORITY_WEIGHT: Record<KitchenOrder['priority'], number> = {
    urgent: 0,
    high: 1,
    normal: 2,
  };

  const getTicketTimestamp = (ticket: KitchenOrder): number => {
    const linked = orders.find((o) => o.id === ticket.orderId);
    const iso = linked?.createdAt ?? ticket.startedAt ?? ticket.estimatedReadyTime;
    return iso ? new Date(iso).getTime() : 0;
  };

  const isPriorityLocked = (ticket: KitchenOrder): boolean => {
    const linked = orders.find((o) => o.id === ticket.orderId);
    return (
      ticket.status === 'completed' ||
      linked?.status === 'cancelled' ||
      linked?.status === 'refunded'
    );
  };

  const navItems: SidebarNavItem[] = [
    { id: 'board', label: 'Kanban Order Board', icon: <Kanban className="h-4 w-4" />, badge: pending.length + preparing.length },
    { id: 'prep-times', label: 'Prep Time Config', icon: <Timer className="h-4 w-4" /> },
    { id: 'shifts', label: 'Staff Shifts', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'ingredients', label: 'Ingredients & Stock', icon: <Package className="h-4 w-4" />, badge: inventory.filter((i) => i.status !== 'in_stock').length },
    { id: 'stats', label: 'Kitchen Performance', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'profile', label: 'Staff Profile', icon: <User className="h-4 w-4" /> },
  ];

  const moveTicket = (id: string, nextStatus: KitchenOrderStatus) => {
    const res = kitchenUpdateOrderStatus(id, nextStatus, user?.id ?? 'user-kitchen-1');
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const handleSaveOrderPrepTime = () => {
    if (!editingOrderPrep) return;
    const mins = Number(editingOrderPrep.value);
    const res = updateKitchenOrderPrepTime(editingOrderPrep.id, mins);
    if (res.ok) {
      toast.success(res.message);
      setEditingOrderPrep(null);
    } else {
      toast.error(res.message);
    }
  };

  const handleSaveFoodPrepTime = (foodId: string, fallback: number) => {
    const raw = foodPrepDrafts[foodId] ?? String(fallback);
    const mins = Number(raw);
    const res = updateFoodPreparationTime(foodId, mins);
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const columns: { key: KitchenOrderStatus; title: string; accent: string; actionLabel?: string; next?: KitchenOrderStatus }[] = [
    { key: 'pending', title: 'New / Pending', accent: 'border-amber-400', actionLabel: 'Start Preparing', next: 'preparing' },
    { key: 'preparing', title: 'Preparing', accent: 'border-[#F97316]', actionLabel: 'Mark Ready for Pickup', next: 'ready' },
    { key: 'ready', title: 'Ready for Pickup', accent: 'border-purple-500', actionLabel: 'Complete Handover', next: 'completed' },
    { key: 'completed', title: 'Completed', accent: 'border-[#16A34A]' },
  ];

  return (
    <DashboardLayout
      requiredRole="kitchen"
      title="Kitchen Display System (KDS)"
      subtitle="Live Kanban prep board synced with Restaurant Desk & Delivery Dispatch."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KPICard title="New Queue" value={pending.length} subtitle="Ready to fire" icon={<Clock className="h-5 w-5" />} accent="gold" />
        <KPICard title="Cooking Now" value={preparing.length} subtitle={`${delayedOrders.length} exceeding est.`} icon={<Flame className="h-5 w-5" />} accent="orange" />
        <KPICard title="Urgent Orders" value={urgentCount} subtitle="Highest prep priority" icon={<AlertTriangle className="h-5 w-5" />} accent="orange" />
        <KPICard title="Ready for Rider" value={ready.length} subtitle="Awaiting pickup" icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
        <KPICard title="Avg Prep Time" value="15.4 min" subtitle="Range: 1–180 min" icon={<ChefHat className="h-5 w-5" />} accent="navy" />
      </div>

      {delayedOrders.length > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>
            <strong>Delayed Order Alert:</strong> {delayedOrders.map((d) => d.orderNumber).join(', ')} exceeded estimated preparation time!
          </span>
        </div>
      )}

      {activeTab === 'board' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Priority Filter:</span>
              {([
                { id: 'all', label: `All (${kitchenOrders.length})` },
                { id: 'urgent', label: `Urgent (${kitchenOrders.filter((k) => k.priority === 'urgent').length})` },
                { id: 'high', label: `High (${kitchenOrders.filter((k) => k.priority === 'high').length})` },
                { id: 'normal', label: `Normal (${kitchenOrders.filter((k) => k.priority === 'normal').length})` },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPriorityFilter(f.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    priorityFilter === f.id
                      ? 'bg-[#F97316] text-white'
                      : 'bg-orange-50/70 text-slate-700 hover:bg-orange-100 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">Sorted by Priority (Urgent → High → Normal), then Oldest First</span>
          </div>

          <div className="grid gap-4 lg:grid-cols-4">
            {columns.map((col) => {
              const items = kitchenOrders
                .filter((k) => k.status === col.key)
                .filter((k) => priorityFilter === 'all' || k.priority === priorityFilter)
                .sort((a, b) => {
                  const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
                  if (pDiff !== 0) return pDiff;
                  return getTicketTimestamp(a) - getTicketTimestamp(b);
                });
              return (
              <div key={col.key} className={`rounded-2xl border-t-4 ${col.accent} border border-orange-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900`}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-heading text-sm font-bold text-slate-900 dark:text-white">{col.title}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-slate-800">{items.length}</span>
                </div>

                <div className="space-y-3">
                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                      No tickets
                    </p>
                  ) : (
                    items.map((ticket) => {
                      const timing = getTicketTiming(ticket);
                      const isEditingPrep = editingOrderPrep?.id === ticket.id;
                      const canEditPrep = ticket.status === 'pending' || ticket.status === 'preparing';

                      return (
                        <div
                          key={ticket.id}
                          className={`rounded-xl border p-3.5 transition ${
                            timing.isExceeded
                              ? 'border-rose-400 bg-rose-50/70 ring-2 ring-rose-500/20 dark:border-rose-700 dark:bg-rose-950/25'
                              : 'border-orange-100 bg-orange-50/40 dark:border-slate-700 dark:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-heading text-sm font-bold text-slate-900 dark:text-white">{ticket.orderNumber}</span>
                            <div className="flex items-center gap-1.5">
                              {timing.isExceeded && <StatusBadge status="urgent" label="Overdue" />}
                              <StatusBadge status={ticket.priority} />
                            </div>
                          </div>

                          {/* Estimated & Remaining Prep Time */}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-semibold text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-200">
                              <Timer className="h-3 w-3 text-[#F97316]" /> Est: {timing.estMinutes}m
                            </span>

                            {ticket.startedAt && ticket.status === 'preparing' && (
                              <>
                                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-0.5 font-mono font-bold text-[#FACC15]">
                                  <Clock className="h-3 w-3" /> {formatDuration(timing.elapsedSec)}
                                </span>
                                <span
                                  className={`inline-flex items-center rounded-lg px-2 py-0.5 font-mono font-bold ${
                                    timing.isExceeded
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20'
                                  }`}
                                >
                                  {timing.isExceeded
                                    ? `+${formatDuration(timing.remainingSec)} over`
                                    : `${formatDuration(timing.remainingSec)} left`}
                                </span>
                              </>
                            )}
                          </div>

                          {canEditPrep && (
                            <div className="mt-2">
                              {isEditingPrep ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={1}
                                    max={180}
                                    value={editingOrderPrep.value}
                                    onChange={(e) =>
                                      setEditingOrderPrep({ id: ticket.id, value: e.target.value })
                                    }
                                    aria-label={`Prep minutes for ${ticket.orderNumber}`}
                                    className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                                  />
                                  <span className="text-[11px] text-slate-500">min</span>
                                  <button
                                    type="button"
                                    onClick={handleSaveOrderPrepTime}
                                    aria-label="Save prep time"
                                    className="rounded-lg bg-[#16A34A] p-1 text-white"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingOrderPrep({
                                      id: ticket.id,
                                      value: String(timing.estMinutes),
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F97316] hover:underline"
                                >
                                  <Edit3 className="h-3 w-3" /> Update Est. Time
                                </button>
                              )}
                            </div>
                          )}

                          {!isPriorityLocked(ticket) && (
                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-slate-500">Priority:</span>
                              <select
                                value={ticket.priority}
                                onChange={(e) => {
                                  const res = updateKitchenOrderPriority(
                                    ticket.id,
                                    e.target.value as KitchenOrder['priority']
                                  );
                                  if (res.ok) toast.success(res.message);
                                  else toast.error(res.message);
                                }}
                                aria-label={`Priority for ${ticket.orderNumber}`}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                              >
                                <option value="normal">Normal</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                              </select>
                            </div>
                          )}

                          <ul className="mt-2.5 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                            {ticket.items.map((it) => (
                              <li key={it.id} className="font-medium">
                                {it.quantity}× {it.name}
                              </li>
                            ))}
                          </ul>

                          {ticket.specialInstructions && (
                            <p className="mt-2 rounded-lg bg-amber-100/70 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                              Note: {ticket.specialInstructions}
                            </p>
                          )}

                          {col.next && col.actionLabel && (
                            <button
                              type="button"
                              onClick={() => moveTicket(ticket.id, col.next!)}
                              className="mt-3 w-full rounded-xl bg-[#F97316] py-2 text-xs font-bold text-white transition hover:bg-[#EA580C]"
                            >
                              {col.actionLabel}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {activeTab === 'prep-times' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Food Item Preparation Times (1–180 Minutes)</h2>
            <p className="mt-1 text-xs text-slate-500">
              Configured times automatically set default prep estimates for incoming kitchen orders.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {foodItems.map((item) => {
              const draftVal = foodPrepDrafts[item.id] ?? String(item.preparationTime);
              return (
                <div key={item.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? 'bg-[#16A34A]' : 'bg-rose-600'}`} />
                      <h3 className="font-heading text-sm font-bold">{item.name}</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Current Est: {item.preparationTime} mins</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={draftVal}
                      onChange={(e) =>
                        setFoodPrepDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      aria-label={`Preparation minutes for ${item.name}`}
                      className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                    <span className="text-xs text-slate-500">mins</span>
                    <button
                      type="button"
                      onClick={() => handleSaveFoodPrepTime(item.id, item.preparationTime)}
                      className="ml-auto rounded-xl bg-[#F97316] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'shifts' && <StaffShiftScheduleSection />}

      {activeTab === 'ingredients' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {inventory.map((inv) => (
            <div key={inv.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-sm font-bold">{inv.name}</h3>
                  <p className="text-xs text-slate-500">{inv.quantity} {inv.unit} remaining</p>
                </div>
                <StatusBadge status={inv.status} />
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateInventoryQuantity(inv.id, -inv.quantity);
                    toast.warning(`${inv.name} flagged out of stock`);
                  }}
                  className="flex-1 rounded-xl border border-rose-200 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  Mark Empty
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateInventoryQuantity(inv.id, 10);
                    toast.success(`Restocked ${inv.name}`);
                  }}
                  className="flex-1 rounded-xl bg-[#16A34A] py-1.5 text-xs font-bold text-white"
                >
                  +10 Refill
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 font-heading text-base font-bold">Hourly Kitchen Throughput</h2>
          <OrdersBarChart data={PREP_STATS} color="#F97316" height={300} />
          <p className="mt-3 text-xs text-slate-500">
            Completed today: {completed.length} tickets • Active pipeline: {pending.length + preparing.length + ready.length} tickets.
          </p>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-md rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">{user?.name}</h2>
          <p className="text-sm text-[#F97316]">Head Chef • Spice & Saffron Kitchen</p>
          <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <p>Email: {user?.email}</p>
            <p>Phone: {user?.phone}</p>
            <p>Shift: Morning / Peak Lunch</p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
