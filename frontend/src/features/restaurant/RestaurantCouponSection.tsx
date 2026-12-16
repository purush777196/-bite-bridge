'use client';

import { useMemo, useState } from 'react';
import { Copy, Edit3, Plus, Power, Search, Ticket, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/States';
import { usePlatformStore } from '@/stores/platformStore';
import type { Coupon } from '@/types';
import { formatCurrency } from '@/utils';
import {
  evaluateCouponStatus,
  getRemainingCouponUsage,
  validateRestaurantCouponInput,
  type RestaurantCouponStatus,
} from '@/utils/restaurantCoupons';

interface RestaurantCouponSectionProps {
  restaurantId: string;
}

function toDateInputValue(iso: string): string {
  return iso ? iso.slice(0, 10) : '';
}

export function RestaurantCouponSection({ restaurantId }: RestaurantCouponSectionProps) {
  const {
    coupons,
    createRestaurantCoupon,
    updateRestaurantCoupon,
    toggleRestaurantCouponActive,
  } = usePlatformStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RestaurantCouponStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const [referenceDates] = useState(() => ({
    validFrom: new Date().toISOString().slice(0, 10),
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  }));

  const [form, setForm] = useState(() => ({
    code: '',
    name: '',
    description: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '15',
    minimumOrder: '299',
    maximumDiscount: '150',
    usageLimit: '200',
    userLimit: '2',
    validFrom: referenceDates.validFrom,
    validUntil: referenceDates.validUntil,
    isActive: true,
  }));

  const restaurantCoupons = useMemo(
    () =>
      coupons.filter((c) => c.applicableRestaurants?.includes(restaurantId)),
    [coupons, restaurantId]
  );

  const visibleCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurantCoupons.filter((c) => {
      const status = evaluateCouponStatus(c);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [restaurantCoupons, searchQuery, statusFilter]);

  const openCreateModal = () => {
    const from = new Date().toISOString().slice(0, 10);
    const until = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditingCoupon(null);
    setForm({
      code: '',
      name: '',
      description: '',
      type: 'percentage',
      value: '15',
      minimumOrder: '299',
      maximumDiscount: '150',
      usageLimit: '200',
      userLimit: '2',
      validFrom: from,
      validUntil: until,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setForm({
      code: coupon.code,
      name: coupon.name,
      description: coupon.description,
      type: coupon.type === 'fixed' ? 'fixed' : 'percentage',
      value: String(coupon.value),
      minimumOrder: String(coupon.minimumOrder),
      maximumDiscount: coupon.maximumDiscount !== undefined ? String(coupon.maximumDiscount) : '',
      usageLimit: String(coupon.usageLimit),
      userLimit: String(coupon.userLimit),
      validFrom: toDateInputValue(coupon.validFrom),
      validUntil: toDateInputValue(coupon.validUntil),
      isActive: coupon.isActive,
    });
    setModalOpen(true);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      toast.success(`Copied coupon code ${code}`);
    } catch {
      toast.info(`Coupon code: ${code}`);
    }
  };

  const handleSave = () => {
    const maxDiscRaw = form.maximumDiscount.trim();
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      value: Number(form.value),
      minimumOrder: Number(form.minimumOrder),
      maximumDiscount: maxDiscRaw ? Number(maxDiscRaw) : undefined,
      usageLimit: Math.round(Number(form.usageLimit)),
      userLimit: Math.round(Number(form.userLimit)),
      validFrom: form.validFrom ? `${form.validFrom}T00:00:00.000Z` : '',
      validUntil: form.validUntil ? `${form.validUntil}T23:59:59.000Z` : '',
      isActive: form.isActive,
    };

    const validationError = validateRestaurantCouponInput(
      payload,
      coupons,
      restaurantId,
      editingCoupon?.id
    );
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const res = editingCoupon
      ? updateRestaurantCoupon(editingCoupon.id, restaurantId, payload)
      : createRestaurantCoupon(restaurantId, payload);

    if (res.ok) {
      toast.success(res.message);
      setModalOpen(false);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <Ticket className="h-5 w-5 text-[#F97316]" /> Coupon Management ({restaurantCoupons.length})
          </h2>
          <p className="text-xs text-slate-500">
            Create, edit, search, and monitor restaurant-specific promo codes with usage caps.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#ea580c]"
        >
          <Plus className="h-4 w-4" /> Create Coupon
        </button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coupon code or description..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'Active', 'Upcoming', 'Expired', 'Disabled'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === status
                  ? 'bg-[#0F172A] text-white dark:bg-[#F97316]'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {visibleCoupons.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No matching restaurant coupons"
          description="Create a promo code or adjust your search/status filter."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleCoupons.map((coupon) => {
            const status = evaluateCouponStatus(coupon);
            const remaining = getRemainingCouponUsage(coupon);
            const badgeStyle =
              status === 'Active'
                ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
                : status === 'Upcoming'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : status === 'Expired'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

            return (
              <div
                key={coupon.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#F97316]">
                        {coupon.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(coupon.code)}
                        aria-label={`Copy coupon ${coupon.code}`}
                        title="Copy coupon code"
                        className="rounded-lg border border-orange-200 bg-orange-50/70 p-1 text-[#F97316] hover:bg-orange-100 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                        {status}
                      </span>
                    </div>
                    <p className="mt-1.5 font-heading text-sm font-bold">{coupon.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{coupon.description}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleRestaurantCouponActive(coupon.id, restaurantId);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.message);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
                        coupon.isActive
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {coupon.isActive ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(coupon)}
                      aria-label={`Edit coupon ${coupon.code}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-800/60">
                  <div>
                    <p className="text-slate-500">Discount</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      {coupon.type === 'percentage'
                        ? `${coupon.value}%${
                            coupon.maximumDiscount ? ` (max ${formatCurrency(coupon.maximumDiscount)})` : ''
                          }`
                        : `Flat ${formatCurrency(coupon.value)}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Min Order</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      {formatCurrency(coupon.minimumOrder)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Validity</p>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {toDateInputValue(coupon.validFrom)} → {toDateInputValue(coupon.validUntil)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  <span>
                    Used: <strong>{coupon.usedCount}</strong> / {coupon.usageLimit} • Remaining:{' '}
                    <strong className="text-[#16A34A]">{remaining}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Users className="h-3.5 w-3.5" /> Limit {coupon.userLimit}/customer
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCoupon ? `Edit Coupon ${editingCoupon.code}` : 'Create Restaurant Coupon'}
      >
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Coupon Code</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. SPICE20"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Title</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Spice Heritage 20% Off"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe eligibility & savings"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Discount Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as 'percentage' | 'fixed' })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">
                {form.type === 'percentage' ? 'Discount Value (%)' : 'Discount Value (₹)'}
              </label>
              <input
                type="number"
                min={1}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Min Order Value (₹)</label>
              <input
                type="number"
                min={0}
                value={form.minimumOrder}
                onChange={(e) => setForm({ ...form, minimumOrder: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">
                Max Discount Cap (₹, optional)
              </label>
              <input
                type="number"
                min={1}
                value={form.maximumDiscount}
                onChange={(e) => setForm({ ...form, maximumDiscount: e.target.value })}
                placeholder="No cap"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Start Date</label>
              <input
                type="date"
                value={form.validFrom}
                onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Expiry Date</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Total Usage Limit</label>
              <input
                type="number"
                min={1}
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Per-Customer Limit</label>
              <input
                type="number"
                min={1}
                value={form.userLimit}
                onChange={(e) => setForm({ ...form, userLimit: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-[#16A34A]"
            />
            Coupon is enabled
          </label>

          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-xl bg-[#F97316] py-2.5 text-sm font-bold text-white"
          >
            {editingCoupon ? 'Save Coupon Changes' : 'Create Coupon'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
