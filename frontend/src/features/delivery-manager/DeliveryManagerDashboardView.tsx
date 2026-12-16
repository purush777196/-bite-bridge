'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bike,
  Download,
  Map,
  MapPin,
  Route,
  Settings,
  Truck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard, EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { OrdersBarChart } from '@/components/charts/Charts';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type { Delivery } from '@/types';
import { exportToCSV, formatCurrency, formatDateTime } from '@/utils';

const ZONE_CHART = [
  { label: 'Indiranagar', orders: 24 },
  { label: 'Koramangala', orders: 26 },
  { label: 'MG Road', orders: 22 },
  { label: 'Jayanagar', orders: 25 },
];

export function DeliveryManagerDashboardView() {
  const { user } = useAuthStore();
  const {
    deliveries,
    deliveryPartners,
    riderAvailabilityHistory,
    deliveryZones,
    users,
    settings,
    assignDeliveryPartner,
    resolveDeliveryIssue,
    addDeliveryZone,
    updateDeliveryZone,
    updatePlatformSettings,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('dispatch');
  const [selectedPartnerMap, setSelectedPartnerMap] = useState<Record<string, string>>({});
  const [selectedTrendPartnerId, setSelectedTrendPartnerId] = useState<string>(deliveryPartners[0]?.id ?? '');
  const [newZone, setNewZone] = useState({ name: '', city: 'Bangalore', pincodes: '560001', baseFee: 30, estimatedTime: 25 });
  const [autoAssign, setAutoAssign] = useState(settings.autoAssignDelivery);

  const unassignedDeliveries = deliveries
    .filter((d) => !d.deliveryPartnerId && d.status !== 'delivered')
    .sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));

  const getWaitingBadge = (createdAt?: string) => {
    const ms = createdAt ? Date.parse(createdAt) : NaN;
    if (Number.isNaN(ms)) {
      return { label: 'Unknown wait', cls: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400', isOver30: false };
    }
    const mins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (mins < 15) {
      return { label: 'Under 15 minutes', cls: 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15', isOver30: false };
    }
    if (mins <= 30) {
      return { label: '15–30 minutes', cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400', isOver30: false };
    }
    return { label: 'Over 30 minutes', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300', isOver30: true };
  };
  const activeDeliveries = deliveries.filter((d) => ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(d.status));
  const completedDeliveries = deliveries.filter((d) => d.status === 'delivered');
  const issueDeliveries = deliveries.filter((d) => (d.issueReported && !d.issueReported.resolved) || d.status === 'failed');
  const onlinePartners = deliveryPartners.filter((p) => p.isOnline);

  const navItems: SidebarNavItem[] = [
    { id: 'dispatch', label: 'Dispatch & Map', icon: <Map className="h-4 w-4" />, badge: unassignedDeliveries.length },
    { id: 'partners', label: 'Delivery Partners', icon: <Bike className="h-4 w-4" /> },
    { id: 'zones', label: 'Delivery Zones', icon: <MapPin className="h-4 w-4" /> },
    { id: 'alerts', label: 'Alerts & Issues', icon: <AlertTriangle className="h-4 w-4" />, badge: issueDeliveries.length },
    { id: 'routes', label: 'Route Optimization', icon: <Route className="h-4 w-4" /> },
    { id: 'analytics', label: 'Fleet Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'Dispatch Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const getPartnerName = (partnerId?: string) => {
    if (!partnerId) return 'Unassigned';
    const p = deliveryPartners.find((dp) => dp.id === partnerId);
    const u = users.find((usr) => usr.id === p?.userId);
    return u?.name ?? partnerId;
  };

  const columns: Column<Delivery>[] = [
    { key: 'orderNumber', header: 'Order', render: (d) => <span className="font-heading font-bold">{d.orderNumber}</span> },
    { key: 'route', header: 'Pickup → Drop', render: (d) => <span className="text-xs">{d.restaurantAddress.label} → {d.customerAddress.label}</span> },
    { key: 'partner', header: 'Rider', render: (d) => <span className="text-xs font-semibold">{getPartnerName(d.deliveryPartnerId)}</span> },
    { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} /> },
    {
      key: 'assign',
      header: 'Assign / Reassign',
      render: (d) =>
        d.status === 'delivered' ? (
          <span className="text-xs text-slate-400">Completed</span>
        ) : (
          <div className="flex items-center gap-2">
            <select
              value={selectedPartnerMap[d.id] ?? d.deliveryPartnerId ?? deliveryPartners[0]?.id ?? ''}
              onChange={(e) => setSelectedPartnerMap({ ...selectedPartnerMap, [d.id]: e.target.value })}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {deliveryPartners.map((p) => (
                <option key={p.id} value={p.id}>
                  {getPartnerName(p.id)} ({p.isOnline ? 'Online' : 'Offline'})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const pid = selectedPartnerMap[d.id] ?? d.deliveryPartnerId ?? deliveryPartners[0]?.id;
                if (!pid) return;
                const res = assignDeliveryPartner(d.id, pid, user?.id ?? 'user-dm-1');
                if (res.ok) toast.success(res.message);
                else toast.error(res.message);
              }}
              className="rounded-lg bg-[#F97316] px-2.5 py-1 text-xs font-bold text-white"
            >
              Assign
            </button>
          </div>
        ),
    },
  ];

  return (
    <DashboardLayout
      requiredRole="delivery-manager"
      title="Delivery Operations Center"
      subtitle="Monitor live fleet movement, manually assign or reassign riders, and tune zone surge multipliers."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerActions={
        <button
          type="button"
          onClick={() => {
            exportToCSV(
              'delivery-operations-report.csv',
              deliveries.map((d) => ({
                orderNumber: d.orderNumber,
                status: d.status,
                rider: getPartnerName(d.deliveryPartnerId),
                distanceKm: d.distance ?? 0,
                earnings: d.earnings,
              }))
            );
            toast.success('Exported delivery operations CSV!');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316]"
        >
          <Download className="h-3.5 w-3.5" /> Delivery Report
        </button>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Active Deliveries" value={activeDeliveries.length} subtitle="In flight right now" icon={<Truck className="h-5 w-5" />} accent="orange" />
        <KPICard title="Pending Assignment" value={unassignedDeliveries.length} subtitle="Ready at kitchens" icon={<UserCheck className="h-5 w-5" />} accent="gold" />
        <KPICard title="Online Fleet" value={`${onlinePartners.length}/${deliveryPartners.length}`} subtitle="Available riders" icon={<Bike className="h-5 w-5" />} accent="green" />
        <KPICard title="SLA Alerts" value={issueDeliveries.length} subtitle="Delayed or issues" icon={<AlertTriangle className="h-5 w-5" />} accent="navy" />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <KPICard
          title="Total Deliveries"
          value={deliveries.length}
          subtitle="All tracked orders"
          icon={<Truck className="h-4 w-4" />}
          accent="navy"
          className="p-4"
        />
        <KPICard
          title="Pending / Unassigned"
          value={unassignedDeliveries.length}
          subtitle="Awaiting rider"
          icon={<UserCheck className="h-4 w-4" />}
          accent="orange"
          className="p-4"
        />
        <KPICard
          title="Completed Deliveries"
          value={completedDeliveries.length}
          subtitle="Delivered orders"
          icon={<Bike className="h-4 w-4" />}
          accent="green"
          className="p-4"
        />
      </div>

      {activeTab === 'dispatch' && (
        <div className="space-y-6">
          {/* Simulated Live Tracking Map */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">Simulated Live Fleet Radar</p>
                <h2 className="font-heading text-lg font-bold">Bangalore Delivery Zones</h2>
              </div>
              <span className="rounded-full bg-[#16A34A]/20 px-3 py-1 text-xs font-semibold text-[#22C55E]">
                ● {onlinePartners.length} Riders Active
              </span>
            </div>
            <div className="relative mt-4 h-56 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/90">
              <svg viewBox="0 0 600 220" className="h-full w-full" aria-hidden="true">
                <path d="M0 55 H600 M0 110 H600 M0 165 H600 M120 0 V220 M240 0 V220 M360 0 V220 M480 0 V220" stroke="#1E293B" strokeWidth="1" />
                <circle cx="150" cy="80" r="46" fill="#F97316" fillOpacity="0.12" stroke="#F97316" strokeDasharray="4 4" />
                <circle cx="340" cy="120" r="55" fill="#16A34A" fillOpacity="0.12" stroke="#16A34A" strokeDasharray="4 4" />
                <circle cx="480" cy="70" r="40" fill="#FACC15" fillOpacity="0.12" stroke="#FACC15" strokeDasharray="4 4" />
                <circle cx="145" cy="75" r="7" fill="#F97316" />
                <text x="158" y="79" fill="#FFF" fontSize="11">Karthik (Out for Delivery)</text>
                <circle cx="330" cy="115" r="7" fill="#16A34A" />
                <text x="342" y="119" fill="#FFF" fontSize="11">Suresh (Available)</text>
                <circle cx="475" cy="72" r="7" fill="#94A3B8" />
                <text x="488" y="76" fill="#94A3B8" fontSize="11">Manoj (Offline)</text>
              </svg>
            </div>
          </div>

          {/* Pending Assignment Queue */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold text-slate-900 dark:text-white">
              Pending Assignment Queue ({unassignedDeliveries.length})
            </h2>
            {unassignedDeliveries.length === 0 ? (
              <EmptyState
                title="No pending deliveries"
                description="All active deliveries currently have a rider assigned."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {unassignedDeliveries.map((d) => {
                  const wait = getWaitingBadge(d.createdAt);
                  return (
                    <div
                      key={d.id}
                      className={`rounded-xl border p-3.5 ${
                        wait.isOver30
                          ? 'border-rose-200 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-500/10'
                          : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                          {d.orderNumber}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${wait.cls}`}>
                            {wait.label}
                          </span>
                          <StatusBadge status={d.status} />
                        </div>
                      </div>
                      <p className="mt-1.5 truncate text-xs text-slate-600 dark:text-slate-300">
                        {d.restaurantAddress.label} → {d.customerAddress.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DataTable
            data={deliveries}
            columns={columns}
            rowKey={(d) => d.id}
            searchPlaceholder="Search order number..."
            searchFilter={(d, q) => d.orderNumber.toLowerCase().includes(q)}
          />

          {/* Available Riders */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold text-slate-900 dark:text-white">
              Available Riders ({onlinePartners.length})
            </h2>
            {onlinePartners.length === 0 ? (
              <EmptyState
                title="No riders available"
                description="All delivery partners are currently offline."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {onlinePartners.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-bold text-slate-900 dark:text-white">
                        {getPartnerName(p.id)}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {p.currentZone ?? 'Bangalore Central'}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#16A34A] dark:bg-emerald-500/15">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                      Online
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'partners' && (
        deliveryPartners.length === 0 ? (
          <EmptyState
            title="No delivery partners"
            description="Registered riders will appear here once onboarded."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {deliveryPartners.map((p) => {
              const activeCount = activeDeliveries.filter((d) => d.deliveryPartnerId === p.id).length;
              const workload =
                activeCount >= 3
                  ? { label: 'High', cls: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400' }
                  : activeCount === 2
                    ? { label: 'Medium', cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' }
                    : { label: 'Low', cls: 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15' };
              return (
                <div key={p.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-base font-bold">{getPartnerName(p.id)}</h3>
                      <p className="text-xs text-slate-500">{p.vehicleType.toUpperCase()} • {p.vehicleNumber}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={p.isOnline ? 'online' : 'offline'} />
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${workload.cls}`}>
                        {workload.label} Workload
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <p>Active Deliveries: <span className="font-bold text-slate-900 dark:text-white">{activeCount}</span></p>
                    <p>Zone: {p.currentZone}</p>
                    <p>Rating: {p.rating} ★ • {p.completedDeliveries} completed</p>
                    <p>Lifetime Earnings: {formatCurrency(p.earnings)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'partners' && (
        <div className="mt-6 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 font-heading text-base font-bold text-slate-900 dark:text-white">
            Recent Availability History
          </h2>
          {riderAvailabilityHistory.length === 0 ? (
            <EmptyState
              title="No availability changes yet"
              description="Rider online/offline status transitions will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {riderAvailabilityHistory.map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-slate-900 dark:text-white">
                      {getPartnerName(ev.partnerId)}
                    </span>
                    <StatusBadge status={ev.isOnline ? 'online' : 'offline'} />
                  </div>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatDateTime(ev.changedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'partners' && (
        <div className="mt-6 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 font-heading text-base font-bold text-slate-900 dark:text-white">
            Rider Performance Leaderboard
          </h2>
          {(() => {
            const rankedRiders = deliveryPartners
              .map((p) => {
                const riderDeliveries = deliveries.filter((d) => d.deliveryPartnerId === p.id);
                const assigned = riderDeliveries.length;
                const completed = riderDeliveries.filter((d) => d.status === 'delivered').length;
                const completionRate = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
                return {
                  id: p.id,
                  name: getPartnerName(p.id),
                  assigned,
                  completed,
                  completionRate,
                };
              })
              .filter((r) => r.assigned > 0)
              .sort(
                (a, b) =>
                  b.completed - a.completed ||
                  b.completionRate - a.completionRate ||
                  a.name.localeCompare(b.name)
              );

            if (rankedRiders.length === 0) {
              return (
                <EmptyState
                  title="No ranked riders yet"
                  description="Riders with assigned deliveries will appear on the leaderboard."
                />
              );
            }

            return (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {rankedRiders.map((r, idx) => (
                  <div key={`leader-${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-50 font-heading text-[11px] font-bold text-[#F97316] dark:bg-orange-500/15">
                        #{idx + 1}
                      </span>
                      <span className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                        {r.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-600 dark:text-slate-300">
                        {r.completed} completed
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-[#16A34A] dark:bg-emerald-500/15">
                        {r.completionRate}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {activeTab === 'zones' && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Zone Name"
              value={newZone.name}
              onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Pincodes (comma-sep)"
              value={newZone.pincodes}
              onChange={(e) => setNewZone({ ...newZone, pincodes: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              placeholder="Base Fee ₹"
              value={newZone.baseFee}
              onChange={(e) => setNewZone({ ...newZone, baseFee: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              placeholder="ETA min"
              value={newZone.estimatedTime}
              onChange={(e) => setNewZone({ ...newZone, estimatedTime: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newZone.name.trim()) return;
                addDeliveryZone({
                  name: newZone.name,
                  city: newZone.city,
                  pincodes: newZone.pincodes.split(',').map((s) => s.trim()),
                  baseFee: newZone.baseFee,
                  estimatedTime: newZone.estimatedTime,
                  activePartners: 8,
                  isActive: true,
                  surgeMultiplier: 1.0,
                });
                setNewZone({ name: '', city: 'Bangalore', pincodes: '560001', baseFee: 30, estimatedTime: 25 });
                toast.success('Delivery zone added!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add Zone
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {deliveryZones.map((z) => (
              <div key={z.id} className="flex items-center justify-between rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h3 className="font-heading text-sm font-bold">{z.name}</h3>
                  <p className="text-xs text-slate-500">Pincodes: {z.pincodes.join(', ')} • Base {formatCurrency(z.baseFee)}</p>
                  <p className="mt-1 text-xs font-semibold text-[#F97316]">Surge: {z.surgeMultiplier}x • {z.activePartners} riders</p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => updateDeliveryZone(z.id, { surgeMultiplier: z.surgeMultiplier >= 1.5 ? 1.0 : 1.3 })}
                    className="rounded-lg border border-orange-200 px-3 py-1 text-xs font-semibold text-[#F97316]"
                  >
                    Toggle Surge
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDeliveryZone(z.id, { isActive: !z.isActive })}
                    className={`rounded-lg px-3 py-1 text-xs font-bold text-white ${z.isActive ? 'bg-[#16A34A]' : 'bg-slate-500'}`}
                  >
                    {z.isActive ? 'Active' : 'Paused'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {issueDeliveries.length === 0 ? (
            <EmptyState title="Zero active delivery alerts" description="All ongoing dispatches are running within target SLA." />
          ) : (
            issueDeliveries.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/40 dark:bg-rose-950/20">
                <div>
                  <h3 className="font-heading text-sm font-bold text-rose-800 dark:text-rose-200">
                    {d.orderNumber} — {d.issueReported?.type.replaceAll('_', ' ') ?? 'Delayed'}
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-300">{d.issueReported?.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resolveDeliveryIssue(d.id);
                    toast.success(`Resolved alert for ${d.orderNumber}`);
                  }}
                  className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white"
                >
                  Mark Resolved
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'routes' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold">Simulated Route Optimization Engine</h2>
              <p className="text-xs text-slate-500">Batches nearby kitchen pickups to reduce empty rider kilometers.</p>
            </div>
            <button
              type="button"
              onClick={() => toast.success('Optimized active dispatch sequence: saved ~18% travel distance!')}
              className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white"
            >
              Run Route Optimizer
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Clustered Drops</p>
              <p className="mt-1 font-heading text-xl font-bold">Indiranagar Loop</p>
              <p className="text-xs text-[#16A34A]">Est. 4.2 mins saved/order</p>
            </div>
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Avg Rider Idle Time</p>
              <p className="mt-1 font-heading text-xl font-bold">3.8 mins</p>
              <p className="text-xs text-slate-500">Down from 7.1 mins</p>
            </div>
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">On-Time SLA</p>
              <p className="mt-1 font-heading text-xl font-bold">96.4%</p>
              <p className="text-xs text-[#16A34A]">Target ≥ 94%</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">Delivery Status Distribution</h2>
            {deliveries.length === 0 ? (
              <EmptyState
                title="No delivery records"
                description="Status distribution will appear once deliveries are recorded."
              />
            ) : (
              <OrdersBarChart
                data={[
                  { label: 'Pending', orders: unassignedDeliveries.length },
                  { label: 'In Transit', orders: activeDeliveries.length },
                  { label: 'Delivered', orders: deliveries.filter((d) => d.status === 'delivered').length },
                  { label: 'Failed', orders: deliveries.filter((d) => d.status === 'failed').length },
                ]}
                color="#F97316"
                height={240}
              />
            )}
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">Average Delivery Time by Zone (Minutes)</h2>
            <OrdersBarChart data={ZONE_CHART} color="#F97316" height={280} />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">Delivery Zone Performance</h2>
            {deliveryZones.length === 0 ? (
              <EmptyState
                title="No delivery zones"
                description="Add delivery zones to track zone-level performance."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {deliveryZones.map((zone) => {
                  const zoneDeliveries = deliveries.filter(
                    (d) =>
                      zone.pincodes.includes(d.customerAddress.pincode) ||
                      zone.pincodes.includes(d.restaurantAddress.pincode)
                  );
                  const total = zoneDeliveries.length;
                  const completed = zoneDeliveries.filter((d) => d.status === 'delivered').length;
                  const failed = zoneDeliveries.filter((d) => d.status === 'failed').length;
                  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

                  return (
                    <div
                      key={zone.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                          {zone.name}
                        </h3>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#16A34A] dark:bg-emerald-500/15">
                          {completionRate}%
                        </span>
                      </div>
                      {total === 0 ? (
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          No delivery data for this zone yet.
                        </p>
                      ) : (
                        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                            <p className="text-slate-500">Total</p>
                            <p className="font-heading font-bold text-slate-900 dark:text-white">{total}</p>
                          </div>
                          <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                            <p className="text-slate-500">Done</p>
                            <p className="font-heading font-bold text-[#16A34A]">{completed}</p>
                          </div>
                          <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                            <p className="text-slate-500">Failed</p>
                            <p className="font-heading font-bold text-rose-600">{failed}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">Delivery Zone Workload Distribution</h2>
            {deliveryZones.length === 0 ? (
              <EmptyState
                title="No delivery zones"
                description="Add delivery zones to view workload distribution."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {deliveryZones
                  .map((zone) => {
                    const zoneDeliveries = deliveries.filter(
                      (d) =>
                        zone.pincodes.includes(d.customerAddress.pincode) ||
                        zone.pincodes.includes(d.restaurantAddress.pincode)
                    );
                    const total = zoneDeliveries.length;
                    const pending = zoneDeliveries.filter((d) => !d.deliveryPartnerId && d.status !== 'delivered').length;
                    const active = zoneDeliveries.filter((d) =>
                      ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(d.status)
                    ).length;
                    const completed = zoneDeliveries.filter((d) => d.status === 'delivered').length;
                    const totalPendingAll = unassignedDeliveries.length;
                    const pendingShare = totalPendingAll > 0 ? Math.round((pending / totalPendingAll) * 100) : 0;
                    const isHighWorkload = pending >= 3 || pendingShare >= 40;
                    return { zone, total, pending, active, completed, pendingShare, isHighWorkload };
                  })
                  .sort((a, b) => b.pending - a.pending || a.zone.name.localeCompare(b.zone.name))
                  .map(({ zone, total, pending, active, completed, pendingShare, isHighWorkload }) => (
                    <div
                      key={`workload-${zone.id}`}
                      className={`rounded-xl border p-4 ${
                        isHighWorkload
                          ? 'border-rose-200 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-500/10'
                          : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                          {zone.name}
                        </h3>
                        {isHighWorkload ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            High Workload
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {pendingShare}% pending
                          </span>
                        )}
                      </div>
                      <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[11px]">
                        <div className="rounded-lg bg-white p-1.5 dark:bg-slate-900">
                          <p className="text-slate-500">Total</p>
                          <p className="font-heading font-bold text-slate-900 dark:text-white">{total}</p>
                        </div>
                        <div className="rounded-lg bg-white p-1.5 dark:bg-slate-900">
                          <p className="text-slate-500">Pending</p>
                          <p className="font-heading font-bold text-[#F97316]">{pending}</p>
                        </div>
                        <div className="rounded-lg bg-white p-1.5 dark:bg-slate-900">
                          <p className="text-slate-500">Active</p>
                          <p className="font-heading font-bold text-sky-600">{active}</p>
                        </div>
                        <div className="rounded-lg bg-white p-1.5 dark:bg-slate-900">
                          <p className="text-slate-500">Done</p>
                          <p className="font-heading font-bold text-[#16A34A]">{completed}</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-base font-bold">Rider 7-Day Completion Trend</h2>
              {deliveryPartners.length > 0 && (
                <select
                  value={selectedTrendPartnerId || deliveryPartners[0]?.id || ''}
                  onChange={(e) => setSelectedTrendPartnerId(e.target.value)}
                  aria-label="Select rider for completion trend"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {deliveryPartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {getPartnerName(p.id)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {deliveryPartners.length === 0 ? (
              <EmptyState
                title="No riders available"
                description="Completion trends will appear once riders are registered."
              />
            ) : (
              (() => {
                const targetPartnerId = selectedTrendPartnerId || deliveryPartners[0]?.id || '';
                const today = new Date();
                const days = Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(today);
                  d.setDate(today.getDate() - (6 - i));
                  const key = d.toISOString().slice(0, 10);
                  const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  return { key, label, orders: 0 };
                });
                deliveries.forEach((del) => {
                  if (del.deliveryPartnerId !== targetPartnerId || del.status !== 'delivered' || !del.deliveredAt) return;
                  const ms = Date.parse(del.deliveredAt);
                  if (Number.isNaN(ms)) return;
                  const dateKey = new Date(ms).toISOString().slice(0, 10);
                  const bucket = days.find((b) => b.key === dateKey);
                  if (bucket) bucket.orders += 1;
                });
                return <OrdersBarChart data={days.map(({ label, orders }) => ({ label, orders }))} color="#16A34A" height={240} />;
              })()
            )}
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">Rider Delivery Status Breakdown</h2>
            {deliveryPartners.length === 0 ? (
              <EmptyState
                title="No riders available"
                description="Status breakdown will appear once riders are registered."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="pb-2.5 font-semibold">Rider</th>
                      <th className="pb-2.5 font-semibold">Assigned</th>
                      <th className="pb-2.5 font-semibold">Accepted</th>
                      <th className="pb-2.5 font-semibold">Picked Up</th>
                      <th className="pb-2.5 font-semibold">Out</th>
                      <th className="pb-2.5 font-semibold">Delivered</th>
                      <th className="pb-2.5 font-semibold">Cancelled</th>
                      <th className="pb-2.5 font-semibold">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {deliveryPartners
                      .map((p) => {
                        const riderDeliveries = deliveries.filter((d) => d.deliveryPartnerId === p.id);
                        const counts = {
                          assigned: riderDeliveries.filter((d) => d.status === 'assigned').length,
                          accepted: riderDeliveries.filter((d) => d.status === 'accepted').length,
                          picked_up: riderDeliveries.filter((d) => d.status === 'picked_up').length,
                          out_for_delivery: riderDeliveries.filter((d) => d.status === 'out_for_delivery').length,
                          delivered: riderDeliveries.filter((d) => d.status === 'delivered').length,
                          cancelled: riderDeliveries.filter((d) => d.status === 'cancelled').length,
                          failed: riderDeliveries.filter((d) => d.status === 'failed').length,
                        };
                        const activeCount =
                          counts.assigned + counts.accepted + counts.picked_up + counts.out_for_delivery;
                        return { id: p.id, name: getPartnerName(p.id), counts, activeCount };
                      })
                      .sort((a, b) => b.activeCount - a.activeCount || a.name.localeCompare(b.name))
                      .map((r) => (
                        <tr
                          key={`status-breakdown-${r.id}`}
                          className={r.activeCount >= 2 ? 'bg-orange-50/40 dark:bg-orange-500/5' : undefined}
                        >
                          <td className="py-2.5 font-heading font-bold text-slate-900 dark:text-white">
                            <div className="flex items-center gap-2">
                              <span>{r.name}</span>
                              {r.activeCount >= 2 && (
                                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#F97316] dark:bg-orange-500/20">
                                  {r.activeCount} active
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.counts.assigned}</td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.counts.accepted}</td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.counts.picked_up}</td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.counts.out_for_delivery}</td>
                          <td className="py-2.5 font-semibold text-[#16A34A]">{r.counts.delivered}</td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.counts.cancelled}</td>
                          <td className="py-2.5 text-rose-600">{r.counts.failed}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-lg rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Dispatch Automation Settings</h2>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-700">
            <span>Auto-assign nearest available rider when kitchen marks Ready</span>
            <input type="checkbox" checked={autoAssign} onChange={(e) => setAutoAssign(e.target.checked)} className="accent-[#16A34A]" />
          </label>
          <button
            type="button"
            onClick={() => {
              updatePlatformSettings({ autoAssignDelivery: autoAssign }, user?.id ?? 'user-dm-1');
              toast.success('Dispatch settings saved!');
            }}
            className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
          >
            Save Settings
          </button>
        </div>
      )}
    </DashboardLayout>
  );
}
