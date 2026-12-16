'use client';

import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bike,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/Modal';
import type { DeliveryPartner, Restaurant, User } from '@/types';
import { formatDate } from '@/utils';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended' | 'docs_requested';

interface ReviewMeta {
  status: ApprovalStatus;
  rejectionReason?: string;
  reviewNotes?: string;
  updatedAt: string;
}

interface AdminApprovalsSectionProps {
  initialTab?: 'restaurants' | 'riders';
  restaurants: Restaurant[];
  deliveryPartners: DeliveryPartner[];
  users: User[];
  onVerifyRestaurant: (restaurantId: string, verified: boolean) => void;
  onVerifyPartner: (partnerId: string, verified: boolean) => void;
}

const PAGE_SIZE = 8;

export function AdminApprovalsSection({
  initialTab = 'restaurants',
  restaurants,
  deliveryPartners,
  users,
  onVerifyRestaurant,
  onVerifyPartner,
}: AdminApprovalsSectionProps) {
  const [subTab, setSubTab] = useState<'restaurants' | 'riders'>(initialTab);
  const [reviewMeta, setReviewMeta] = useState<Record<string, ReviewMeta>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | '30d' | '90d'>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [drawerTarget, setDrawerTarget] = useState<
    { type: 'restaurant'; id: string } | { type: 'rider'; id: string } | null
  >(null);
  const [confirmApprove, setConfirmApprove] = useState<
    { type: 'restaurant' | 'rider'; id: string; name: string } | null
  >(null);
  const [rejectModal, setRejectModal] = useState<
    { type: 'restaurant' | 'rider'; id: string; name: string; mode: 'reject' | 'docs' } | null
  >(null);
  const [reasonText, setReasonText] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const getRestaurantStatus = (r: Restaurant): ApprovalStatus => {
    const meta = reviewMeta[`restaurant:${r.id}`];
    if (meta) return meta.status;
    return r.isVerified ? 'approved' : 'pending';
  };

  const getRiderStatus = (p: DeliveryPartner): ApprovalStatus => {
    const meta = reviewMeta[`rider:${p.id}`];
    if (meta) return meta.status;
    return p.isVerified ? 'approved' : 'pending';
  };

  const stats = useMemo(() => {
    const rStatuses = restaurants.map(getRestaurantStatus);
    const pStatuses = deliveryPartners.map(getRiderStatus);
    return {
      totalRestaurants: restaurants.length,
      pendingRestaurants: rStatuses.filter((s) => s === 'pending').length,
      approvedRestaurants: rStatuses.filter((s) => s === 'approved').length,
      rejectedRestaurants: rStatuses.filter((s) => s === 'rejected').length,
      suspendedRestaurants: rStatuses.filter((s) => s === 'suspended').length,
      totalRiders: deliveryPartners.length,
      pendingRiders: pStatuses.filter((s) => s === 'pending').length,
      verifiedRiders: pStatuses.filter((s) => s === 'approved').length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurants, deliveryPartners, reviewMeta]);

  const passesDateFilter = (isoDate: string) => {
    if (dateFilter === 'all') return true;
    const days = dateFilter === '30d' ? 30 : 90;
    const t = new Date(isoDate).getTime();
    if (Number.isNaN(t)) return true;
    return t >= Date.now() - days * 24 * 60 * 60 * 1000;
  };

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants
      .filter((r) => {
        const status = getRestaurantStatus(r);
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (!passesDateFilter(r.createdAt)) return false;
        if (q) {
          const owner = userMap.get(r.ownerId);
          const match =
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.phone.toLowerCase().includes(q) ||
            (owner?.name ?? '').toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sortAsc ? cmp : -cmp;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurants, searchQuery, statusFilter, dateFilter, sortAsc, reviewMeta, userMap]);

  const filteredRiders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deliveryPartners
      .filter((p) => {
        const status = getRiderStatus(p);
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (!passesDateFilter(p.createdAt)) return false;
        if (q) {
          const u = userMap.get(p.userId);
          const match =
            (u?.name ?? '').toLowerCase().includes(q) ||
            (u?.email ?? '').toLowerCase().includes(q) ||
            (u?.phone ?? '').toLowerCase().includes(q) ||
            p.vehicleNumber.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sortAsc ? cmp : -cmp;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryPartners, searchQuery, statusFilter, dateFilter, sortAsc, reviewMeta, userMap]);

  const activeListLength = subTab === 'restaurants' ? filteredRestaurants.length : filteredRiders.length;
  const totalPages = Math.max(1, Math.ceil(activeListLength / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedRestaurants = filteredRestaurants.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pagedRiders = filteredRiders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleApprove = (type: 'restaurant' | 'rider', id: string, name: string) => {
    if (type === 'restaurant') {
      onVerifyRestaurant(id, true);
    } else {
      onVerifyPartner(id, true);
    }
    setReviewMeta((prev) => ({
      ...prev,
      [`${type}:${id}`]: {
        ...prev[`${type}:${id}`],
        status: 'approved',
        updatedAt: new Date().toISOString(),
      },
    }));
    toast.success(`${name} approved.`);
  };

  const handleRejectOrDocsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal) return;
    if (!reasonText.trim()) {
      toast.error('Please provide a reason.');
      return;
    }
    const nextStatus: ApprovalStatus = rejectModal.mode === 'reject' ? 'rejected' : 'docs_requested';
    if (rejectModal.type === 'restaurant') {
      onVerifyRestaurant(rejectModal.id, false);
    } else {
      onVerifyPartner(rejectModal.id, false);
    }
    setReviewMeta((prev) => ({
      ...prev,
      [`${rejectModal.type}:${rejectModal.id}`]: {
        ...prev[`${rejectModal.type}:${rejectModal.id}`],
        status: nextStatus,
        rejectionReason: reasonText.trim(),
        updatedAt: new Date().toISOString(),
      },
    }));
    toast.success(
      rejectModal.mode === 'reject'
        ? `${rejectModal.name} rejected.`
        : `Additional documents requested from ${rejectModal.name}.`
    );
    setRejectModal(null);
    setReasonText('');
  };

  const handleSuspend = (type: 'restaurant' | 'rider', id: string, name: string) => {
    if (type === 'restaurant') {
      onVerifyRestaurant(id, false);
    } else {
      onVerifyPartner(id, false);
    }
    setReviewMeta((prev) => ({
      ...prev,
      [`${type}:${id}`]: {
        ...prev[`${type}:${id}`],
        status: 'suspended',
        updatedAt: new Date().toISOString(),
      },
    }));
    toast.success(`${name} suspended.`);
  };

  const drawerRestaurant =
    drawerTarget?.type === 'restaurant'
      ? restaurants.find((r) => r.id === drawerTarget.id) ?? null
      : null;
  const drawerRider =
    drawerTarget?.type === 'rider'
      ? deliveryPartners.find((p) => p.id === drawerTarget.id) ?? null
      : null;

  return (
    <div className="space-y-6">
      {/* Approval Dashboard KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Restaurants"
          value={stats.totalRestaurants}
          subtitle={`${stats.pendingRestaurants} pending • ${stats.approvedRestaurants} approved`}
          icon={<Store className="h-5 w-5" />}
          accent="orange"
        />
        <KPICard
          title="Rejected / Suspended"
          value={`${stats.rejectedRestaurants} / ${stats.suspendedRestaurants}`}
          subtitle="Restaurant applications"
          icon={<ShieldAlert className="h-5 w-5" />}
          accent="navy"
        />
        <KPICard
          title="Delivery Partners"
          value={stats.totalRiders}
          subtitle={`${stats.verifiedRiders} verified`}
          icon={<Bike className="h-5 w-5" />}
          accent="green"
        />
        <KPICard
          title="Pending Rider KYC"
          value={stats.pendingRiders}
          subtitle="Awaiting document review"
          icon={<Clock className="h-5 w-5" />}
          accent="gold"
        />
      </div>

      {/* Sub-tabs & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setSubTab('restaurants');
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'restaurants' ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Store className="h-3.5 w-3.5" /> Restaurants ({restaurants.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('riders');
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'riders' ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bike className="h-3.5 w-3.5" /> Riders ({deliveryPartners.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, email, phone..."
              aria-label="Search applications"
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setCurrentPage(1);
            }}
            aria-label="Filter by verification status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="docs_requested">Docs Requested</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as typeof dateFilter);
              setCurrentPage(1);
            }}
            aria-label="Filter by application date"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Dates</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          {subTab === 'restaurants' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Owner & Contact</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Applied <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pagedRestaurants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                      No restaurant applications match your filters.
                    </td>
                  </tr>
                ) : (
                  pagedRestaurants.map((r) => {
                    const owner = userMap.get(r.ownerId);
                    const status = getRestaurantStatus(r);
                    return (
                      <tr key={r.id} className="hover:bg-orange-50/30 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 font-bold text-[#F97316]">
                              {r.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{r.name}</p>
                              <p className="text-[11px] text-slate-500">{r.cuisine.join(', ')}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{owner?.name ?? 'Owner'}</p>
                          <p className="text-[11px] text-slate-500">{r.email} • {r.phone}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {r.address.city}, {r.address.state}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(r.createdAt)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={status} label={status.replace('_', ' ')} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerTarget({ type: 'restaurant', id: r.id })}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                              <Eye className="inline h-3 w-3 mr-1" />Review
                            </button>
                            {status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => setConfirmApprove({ type: 'restaurant', id: r.id, name: r.name })}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Rider</th>
                  <th className="px-4 py-3">Vehicle & Licence</th>
                  <th className="px-4 py-3">Documents</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Applied <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pagedRiders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                      No rider applications match your filters.
                    </td>
                  </tr>
                ) : (
                  pagedRiders.map((p) => {
                    const u = userMap.get(p.userId);
                    const status = getRiderStatus(p);
                    const verifiedDocs = p.documents.filter((d) => d.verified).length;
                    return (
                      <tr key={p.id} className="hover:bg-orange-50/30 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-[#F97316]">
                              {(u?.name ?? 'R').charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{u?.name ?? p.id}</p>
                              <p className="text-[11px] text-slate-500">{u?.email ?? '—'} • {u?.phone ?? '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold capitalize">{p.vehicleType} • {p.vehicleNumber}</p>
                          <p className="text-[11px] text-slate-500">DL: {p.licenseNumber}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {verifiedDocs}/{p.documents.length} verified
                        </td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(p.createdAt)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={status} label={status.replace('_', ' ')} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerTarget({ type: 'rider', id: p.id })}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                              <Eye className="inline h-3 w-3 mr-1" />Review
                            </button>
                            {status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => setConfirmApprove({ type: 'rider', id: p.id, name: u?.name ?? p.id })}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
          <span className="text-slate-500">
            Page {safePage} of {totalPages} ({activeListLength} total)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Reusable Application Details Drawer */}
      {(drawerRestaurant || drawerRider) && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Application details"
        >
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-heading text-base font-bold">
                  {drawerRestaurant ? drawerRestaurant.name : userMap.get(drawerRider!.userId)?.name ?? drawerRider!.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {drawerRestaurant ? 'Restaurant Application' : 'Delivery Partner Application'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTarget(null)}
                aria-label="Close application drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              {drawerRestaurant ? (
                <>
                  <div className="space-y-1.5 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                    <h4 className="font-bold uppercase tracking-wider text-slate-400">Business Details</h4>
                    <p><span className="text-slate-500">Email:</span> {drawerRestaurant.email}</p>
                    <p><span className="text-slate-500">Phone:</span> {drawerRestaurant.phone}</p>
                    <p><span className="text-slate-500">City:</span> {drawerRestaurant.address.city}, {drawerRestaurant.address.state}</p>
                    <p><span className="text-slate-500">Applied:</span> {formatDate(drawerRestaurant.createdAt)}</p>
                  </div>
                  <div className="space-y-1.5 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                    <h4 className="font-bold uppercase tracking-wider text-slate-400">Verification Checklist</h4>
                    <p className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Status: {getRestaurantStatus(drawerRestaurant)}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                    <h4 className="font-bold uppercase tracking-wider text-slate-400">Rider & Vehicle</h4>
                    <p><span className="text-slate-500">Vehicle:</span> {drawerRider!.vehicleType} ({drawerRider!.vehicleNumber})</p>
                    <p><span className="text-slate-500">Licence:</span> {drawerRider!.licenseNumber}</p>
                    <p><span className="text-slate-500">Applied:</span> {formatDate(drawerRider!.createdAt)}</p>
                  </div>
                  <div className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                    <h4 className="font-bold uppercase tracking-wider text-slate-400">Submitted Documents</h4>
                    {drawerRider!.documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
                        <span className="flex items-center gap-1.5 capitalize">
                          <FileText className="h-3.5 w-3.5 text-slate-400" /> {doc.type.replace('_', ' ')}
                        </span>
                        <StatusBadge status={doc.verified ? 'approved' : 'pending'} label={doc.verified ? 'Verified' : 'Pending'} />
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Admin Review Notes */}
              <div className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <h4 className="font-bold uppercase tracking-wider text-slate-400">Admin Review Notes</h4>
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add internal review notes..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    toast.success('Review note saved (mock session).');
                    setNoteDraft('');
                  }}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-slate-700"
                >
                  Save Note
                </button>
              </div>

              {/* Drawer Actions */}
              <div className="flex flex-wrap gap-2 pt-2">
                {(() => {
                  const type = drawerRestaurant ? 'restaurant' : 'rider';
                  const id = drawerRestaurant ? drawerRestaurant.id : drawerRider!.id;
                  const name = drawerRestaurant
                    ? drawerRestaurant.name
                    : userMap.get(drawerRider!.userId)?.name ?? drawerRider!.id;
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmApprove({ type, id, name })}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModal({ type, id, name, mode: 'reject' })}
                        className="rounded-xl bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModal({ type, id, name, mode: 'docs' })}
                        className="rounded-xl border border-slate-200 px-3 py-2 font-semibold dark:border-slate-700"
                      >
                        Request Docs
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSuspend(type, id, name)}
                        className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-800"
                      >
                        Suspend
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Approve Dialog */}
      <ConfirmDialog
        open={Boolean(confirmApprove)}
        title="Confirm Approval"
        message={confirmApprove ? `Approve ${confirmApprove.name} for platform operations?` : ''}
        confirmLabel="Approve"
        onCancel={() => setConfirmApprove(null)}
        onConfirm={() => {
          if (confirmApprove) {
            handleApprove(confirmApprove.type, confirmApprove.id, confirmApprove.name);
            setConfirmApprove(null);
          }
        }}
      />

      {/* Mandatory Reason Modal for Reject / Request Docs */}
      {rejectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRejectOrDocsSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
          >
            <h3 className="font-heading text-base font-bold">
              {rejectModal.mode === 'reject' ? `Reject ${rejectModal.name}` : `Request Documents: ${rejectModal.name}`}
            </h3>
            <textarea
              rows={3}
              required
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Enter mandatory reason..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectModal(null);
                  setReasonText('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
