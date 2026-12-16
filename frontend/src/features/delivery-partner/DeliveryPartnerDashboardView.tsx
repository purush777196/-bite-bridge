'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Check,
  CheckCircle2,
  History,
  IndianRupee,
  MapPin,
  Navigation,
  Package,
  Power,
  ShieldCheck,
  Star,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard, EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { OrdersBarChart } from '@/components/charts/Charts';
import { DeliveryRequestCard } from './DeliveryRequestCard';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type { Delivery, DeliveryIssue } from '@/types';
import { formatCurrency, formatDateTime } from '@/utils';

const DELIVERY_STEPS: { key: Delivery['status']; label: string }[] = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'out_for_delivery', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

const RIDER_EARNINGS_SERIES = [
  { label: 'Mon', orders: 620 },
  { label: 'Tue', orders: 740 },
  { label: 'Wed', orders: 590 },
  { label: 'Thu', orders: 810 },
  { label: 'Fri', orders: 1050 },
  { label: 'Sat', orders: 1320 },
  { label: 'Sun', orders: 1180 },
];

export function DeliveryPartnerDashboardView() {
  const { user, updateCurrentUser } = useAuthStore();
  const {
    deliveries,
    deliveryPartners,
    payouts,
    togglePartnerOnline,
    deliveryPartnerAccept,
    deliveryPartnerReject,
    deliveryPartnerUpdateStatus,
    reportDeliveryIssue,
  } = usePlatformStore();

  const partner = deliveryPartners.find((p) => p.userId === user?.id) ?? deliveryPartners[0];
  const [activeTab, setActiveTab] = useState('active');
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [issueModalDeliveryId, setIssueModalDeliveryId] = useState<string | null>(null);
  const [issueForm, setIssueForm] = useState<{ type: DeliveryIssue['type']; description: string }>({
    type: 'customer_unavailable',
    description: '',
  });
  const [phoneInput, setPhoneInput] = useState(user?.phone ?? partner.vehicleNumber);

  const incomingRequests = deliveries.filter((d) => d.status === 'assigned' && (!d.deliveryPartnerId || d.deliveryPartnerId === partner.id));
  const activeDeliveries = deliveries.filter(
    (d) => d.deliveryPartnerId === partner.id && ['accepted', 'picked_up', 'out_for_delivery'].includes(d.status)
  );
  const completedDeliveries = deliveries.filter((d) => d.deliveryPartnerId === partner.id && d.status === 'delivered');
  const pendingDeliveriesCount = incomingRequests.length + activeDeliveries.length;
  const totalDeliveriesCount = partner.totalDeliveries + incomingRequests.length;
  const myPayouts = payouts.filter((p) => p.deliveryPartnerId === partner.id);

  const navItems: SidebarNavItem[] = [
    { id: 'active', label: 'Active & Requests', icon: <Navigation className="h-4 w-4" />, badge: incomingRequests.length + activeDeliveries.length },
    { id: 'history', label: 'Completed History', icon: <History className="h-4 w-4" /> },
    { id: 'earnings', label: 'Earnings & Payouts', icon: <Wallet className="h-4 w-4" /> },
    { id: 'profile', label: 'Rider Profile', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <DashboardLayout
      requiredRole="delivery-partner"
      title={`Rider Hub — ${user?.name ?? 'Partner'}`}
      subtitle={`Vehicle: ${partner.vehicleType.toUpperCase()} (${partner.vehicleNumber}) • Zone: ${partner.currentZone ?? 'Bangalore Central'}`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerActions={
        <button
          type="button"
          onClick={() => {
            togglePartnerOnline(partner.id);
            toast.info(partner.isOnline ? 'You are now Offline' : 'You are now Online & ready for pickups!');
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow transition ${
            partner.isOnline ? 'bg-[#16A34A] hover:bg-[#15803D]' : 'bg-slate-600 hover:bg-slate-700'
          }`}
        >
          <Power className="h-3.5 w-3.5" />
          {partner.isOnline ? 'Online' : 'Offline'}
        </button>
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3.5">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name ?? 'Rider'}
              className="h-12 w-12 rounded-full border border-orange-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-[#F97316] dark:bg-orange-500/15">
              <User className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-base font-bold text-slate-900 dark:text-white">
                {user?.name ?? 'Delivery Partner'}
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                ID: {partner.id}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
              {partner.currentZone ?? 'Bangalore Central'}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            partner.isOnline
              ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${partner.isOnline ? 'bg-[#16A34A]' : 'bg-slate-400'}`} />
          {partner.isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Earnings" value={formatCurrency(partner.earnings)} subtitle="Includes tips & surge" icon={<IndianRupee className="h-5 w-5" />} accent="green" />
        <KPICard title="Completed Drops" value={partner.completedDeliveries} subtitle={`Of ${partner.totalDeliveries} assigned`} icon={<Package className="h-5 w-5" />} accent="orange" />
        <KPICard title="Rider Rating" value={`${partner.rating} ★`} subtitle="Top 5% in zone" icon={<Star className="h-5 w-5" />} accent="gold" />
        <KPICard title="Availability" value={partner.isOnline ? 'ONLINE' : 'OFFLINE'} subtitle={partner.currentZone} icon={<Bike className="h-5 w-5" />} accent="navy" />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <KPICard
          title="Total Deliveries"
          value={totalDeliveriesCount}
          subtitle="Assigned & incoming"
          icon={<Package className="h-4 w-4" />}
          accent="navy"
          className="p-4"
        />
        <KPICard
          title="Pending Deliveries"
          value={pendingDeliveriesCount}
          subtitle={`${incomingRequests.length} incoming • ${activeDeliveries.length} active`}
          icon={<Navigation className="h-4 w-4" />}
          accent="orange"
          className="p-4"
        />
        <KPICard
          title="Completed Deliveries"
          value={partner.completedDeliveries + completedDeliveries.length}
          subtitle="Delivered orders"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="green"
          className="p-4"
        />
      </div>

      {activeTab === 'active' && (
        <div className="space-y-6">
          {/* Incoming Requests */}
          <div>
            <h2 className="mb-3 font-heading text-lg font-bold text-slate-900 dark:text-white">
              Incoming Delivery Requests ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <EmptyState title="No new requests" description="Stay online to receive live pickup assignments from nearby kitchens." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {incomingRequests.map((req) => (
                  <DeliveryRequestCard
                    key={req.id}
                    request={req}
                    actions={
                      <>
                        <button
                          type="button"
                          disabled={processingRequestId === req.id}
                          onClick={() => {
                            if (processingRequestId === req.id) return;
                            setProcessingRequestId(req.id);
                            try {
                              const res = deliveryPartnerAccept(req.id, partner.id);
                              if (res.ok) toast.success(res.message);
                              else toast.error(res.message);
                            } finally {
                              setProcessingRequestId(null);
                            }
                          }}
                          className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#16A34A] py-2.5 text-xs font-bold text-white hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Check className="h-4 w-4" /> Accept
                        </button>
                        <button
                          type="button"
                          disabled={processingRequestId === req.id}
                          onClick={() => {
                            if (processingRequestId === req.id) return;
                            setProcessingRequestId(req.id);
                            try {
                              const res = deliveryPartnerReject(req.id, partner.id);
                              toast.info(res.message);
                            } finally {
                              setProcessingRequestId(null);
                            }
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <X className="h-4 w-4" /> Reject
                        </button>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </div>

          {/* Active Deliveries + Simulated Navigation Map + OTP Handover */}
          <div>
            <h2 className="mb-3 font-heading text-lg font-bold text-slate-900 dark:text-white">
              Active Delivery ({activeDeliveries.length})
            </h2>
            {activeDeliveries.length === 0 ? (
              <EmptyState title="No active trip in progress" description="Accept an incoming request above to start navigation." />
            ) : (
              activeDeliveries.map((del) => (
                <div key={del.id} className="grid gap-6 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
                  <div className="space-y-4 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-heading text-lg font-bold">{del.orderNumber}</span>
                        <p className="text-xs text-slate-500">Est. {del.distance ?? 2.8} km • {del.estimatedDuration ?? 14} mins</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-[#16A34A] dark:bg-emerald-500/15">
                          {formatCurrency(del.earnings)}
                        </span>
                        <StatusBadge status={del.status} />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-orange-50/70 p-3.5 text-xs dark:bg-slate-800">
                        <p className="font-bold text-[#F97316]">RESTAURANT PICKUP</p>
                        <p className="mt-1 font-semibold">{del.restaurantAddress.label}</p>
                        <p className="text-slate-500">{del.restaurantAddress.street}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 p-3.5 text-xs dark:bg-slate-800">
                        <p className="font-bold text-[#16A34A]">CUSTOMER DROP-OFF</p>
                        <p className="mt-1 font-semibold">{del.customerAddress.label}</p>
                        <p className="text-slate-500">{del.customerAddress.street}, {del.customerAddress.pincode}</p>
                      </div>
                    </div>

                    {/* Delivery Status Progress */}
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {DELIVERY_STEPS.map((step, idx) => {
                        const currentIdx = DELIVERY_STEPS.findIndex((s) => s.key === del.status);
                        const isCompleted = currentIdx > idx;
                        const isCurrent = currentIdx === idx;
                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition ${
                                isCompleted
                                  ? 'bg-[#16A34A]'
                                  : isCurrent
                                    ? 'bg-[#F97316]'
                                    : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-semibold ${
                                isCompleted
                                  ? 'text-[#16A34A]'
                                  : isCurrent
                                    ? 'text-[#F97316]'
                                    : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {step.label}
                            </p>
                            {isCompleted && (del.deliveredAt || del.updatedAt) ? (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                {formatDateTime(step.key === 'delivered' ? (del.deliveredAt ?? del.updatedAt) : del.updatedAt)}
                              </p>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    {/* Step Transitions */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      {del.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = deliveryPartnerUpdateStatus(del.id, 'picked_up', user?.id ?? 'user-dp-1');
                            if (res.ok) toast.success(res.message);
                            else toast.error(res.message);
                          }}
                          className="rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-bold text-white"
                        >
                          Confirm Pickup from Kitchen
                        </button>
                      )}
                      {del.status === 'picked_up' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = deliveryPartnerUpdateStatus(del.id, 'out_for_delivery', user?.id ?? 'user-dp-1');
                            if (res.ok) toast.success(res.message);
                            else toast.error(res.message);
                          }}
                          className="rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white"
                        >
                          Mark Out for Delivery
                        </button>
                      )}
                      {del.status === 'out_for_delivery' && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter 6-digit demo OTP"
                            className="w-44 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!/^\d{6}$/.test(otpInput)) {
                                toast.error('Please enter a valid 6-digit OTP.');
                                return;
                              }
                              toast.success('Demo-only: 6-digit OTP format confirmed (no server verification).');
                              setOtpInput('');
                            }}
                            className="rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            Confirm Demo OTP
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setIssueModalDeliveryId(del.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:text-amber-300"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" /> Report Issue
                      </button>
                    </div>
                  </div>

                  {/* Simulated Navigation Map */}
                  <div className="lg:col-span-5">
                    <div className="relative flex h-64 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white dark:border-slate-700">
                      <svg viewBox="0 0 320 180" className="absolute inset-0 h-full w-full opacity-45" aria-hidden="true">
                        <path d="M0 40 H320 M0 90 H320 M0 140 H320 M70 0 V180 M160 0 V180 M250 0 V180" stroke="#334155" strokeWidth="1" />
                        <path d="M55 130 Q 140 40 265 55" stroke="#F97316" strokeWidth="4" strokeDasharray="6 4" fill="none" />
                        <circle cx="55" cy="130" r="8" fill="#F97316" />
                        <text x="42" y="150" fill="#FDBA74" fontSize="10" fontWeight="600">Pickup</text>
                        <circle cx="170" cy="70" r="7" fill="#FACC15" />
                        <circle cx="265" cy="55" r="8" fill="#16A34A" />
                        <text x="242" y="42" fill="#86EFAC" fontSize="10" fontWeight="600">Drop-off</text>
                      </svg>
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="rounded-full bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-[#FACC15]">
                          Simulated GPS Navigation
                        </span>
                        <span className="rounded-full bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold">
                          {del.estimatedDuration ?? 14} min ETA
                        </span>
                      </div>
                      <div className="relative z-10 rounded-xl bg-slate-900/85 p-3 text-xs backdrop-blur">
                        <p className="font-semibold">Next Turn: Right onto 12th Main Rd, Indiranagar</p>
                        <p className="text-slate-400">Customer OTP Verification Required at Doorstep</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {completedDeliveries.length === 0 ? (
            <EmptyState
              title="No completed deliveries yet"
              description="Completed trips will appear here once you finish a delivery."
            />
          ) : (
            completedDeliveries.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span className="font-heading text-sm font-bold">{d.orderNumber}</span>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {d.restaurantAddress.label} → {d.customerAddress.label} • {formatDateTime(d.deliveredAt ?? d.updatedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-heading text-base font-bold text-[#16A34A]">{formatCurrency(d.earnings + (d.tip ?? 0))}</p>
                  {d.tip ? <p className="text-[11px] text-amber-600">Includes ₹{d.tip} tip</p> : null}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold text-slate-900 dark:text-white">
              Completed Delivery Earnings Summary
            </h2>
            {completedDeliveries.length === 0 ? (
              <EmptyState
                title="No completed deliveries yet"
                description="Earnings from completed deliveries will appear here."
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total from Completed Deliveries
                  </p>
                  <p className="mt-1 font-heading text-2xl font-bold text-[#16A34A]">
                    {formatCurrency(completedDeliveries.reduce((sum, d) => sum + d.earnings + (d.tip ?? 0), 0))}
                  </p>
                </div>
                <div className="rounded-xl bg-orange-50/80 px-4 py-2.5 text-right dark:bg-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Completed Deliveries</p>
                  <p className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                    {completedDeliveries.length}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 font-heading text-base font-bold">7-Day Rider Earnings (INR)</h2>
            <OrdersBarChart data={RIDER_EARNINGS_SERIES} color="#16A34A" />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Payout History</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myPayouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold">{p.periodStart} to {p.periodEnd}</p>
                    <p className="text-xs text-slate-500">{p.totalDeliveries} deliveries • Tips {formatCurrency(p.tips)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-heading font-bold">{formatCurrency(p.netAmount)}</span>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-md rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Rider Profile & Vehicle</h2>
          <p className="text-xs text-slate-500">License: {partner.licenseNumber} • KYC Verified: {partner.isVerified ? 'Yes' : 'Pending'}</p>
          <input
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => {
              updateCurrentUser({ phone: phoneInput });
              toast.success('Contact updated!');
            }}
            className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
          >
            Update Profile
          </button>
        </div>
      )}

      <Modal open={Boolean(issueModalDeliveryId)} onClose={() => setIssueModalDeliveryId(null)} title="Report Delivery Issue">
        <div className="space-y-3">
          <select
            value={issueForm.type}
            onChange={(e) => setIssueForm({ ...issueForm, type: e.target.value as DeliveryIssue['type'] })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="customer_unavailable">Customer Unavailable</option>
            <option value="address_not_found">Address Not Found</option>
            <option value="restaurant_closed">Restaurant Delayed / Closed</option>
            <option value="vehicle_issue">Vehicle Breakdown</option>
            <option value="other">Other</option>
          </select>
          <textarea
            rows={3}
            value={issueForm.description}
            onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
            placeholder="Describe the issue for Dispatch Manager..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => {
              if (!issueModalDeliveryId) return;
              reportDeliveryIssue(issueModalDeliveryId, issueForm);
              setIssueModalDeliveryId(null);
              toast.warning('Issue flagged to Delivery Manager!');
            }}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white"
          >
            Submit Alert
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
