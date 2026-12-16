'use client';

import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Mail,
  Phone,
  Search,
  Shield,
  ShoppingBag,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/Modal';
import { ROLE_LABELS } from '@/constants';
import type { Order, User, UserRole } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/utils';

interface AdminUsersSectionProps {
  currentUserId?: string;
  users: User[];
  orders: Order[];
  onToggleUserActive: (userId: string) => void;
}

type SortField = 'name' | 'role' | 'createdAt' | 'status';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZE = 8;

function getAccountStatus(u: User): 'active' | 'suspended' | 'inactive' {
  return u.accountStatus ?? (u.isActive ? 'active' : 'suspended');
}

export function AdminUsersSection({
  currentUserId,
  users,
  orders,
  onToggleUserActive,
}: AdminUsersSectionProps) {
  const [userOverrides, setUserOverrides] = useState<Record<string, Partial<User>>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'inactive'>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    email: string;
    phone: string;
    role: UserRole;
  }>({ name: '', email: '', phone: '', role: 'customer' });
  const [pendingStatusUser, setPendingStatusUser] = useState<User | null>(null);

  const mergedUsers = useMemo(
    () =>
      users.map((u) => (userOverrides[u.id] ? { ...u, ...userOverrides[u.id] } : u)),
    [users, userOverrides]
  );

  const stats = useMemo(() => {
    const active = mergedUsers.filter((u) => getAccountStatus(u) === 'active').length;
    const suspended = mergedUsers.filter((u) => getAccountStatus(u) === 'suspended').length;
    const customers = mergedUsers.filter((u) => u.role === 'customer').length;
    const staff = mergedUsers.filter((u) => !['customer', 'delivery-partner'].includes(u.role)).length;

    const latestTime = mergedUsers.reduce((max, u) => {
      const t = new Date(u.createdAt).getTime();
      return Number.isNaN(t) ? max : Math.max(max, t);
    }, Date.now());
    const refDate = new Date(latestTime);
    const newThisMonth = mergedUsers.filter((u) => {
      const d = new Date(u.createdAt);
      return !Number.isNaN(d.getTime()) && d.getMonth() === refDate.getMonth() && d.getFullYear() === refDate.getFullYear();
    }).length;

    return {
      total: mergedUsers.length,
      active,
      suspended,
      newThisMonth,
      customers,
      staff,
    };
  }, [mergedUsers]);

  const filteredAndSortedUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = mergedUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && getAccountStatus(u) !== statusFilter) return false;
      if (q) {
        const matchesName = u.name.toLowerCase().includes(q);
        const matchesEmail = u.email.toLowerCase().includes(q);
        const matchesPhone = (u.phone ?? '').toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesPhone) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'role') {
        cmp = ROLE_LABELS[a.role].localeCompare(ROLE_LABELS[b.role]);
      } else if (sortField === 'status') {
        cmp = getAccountStatus(a).localeCompare(getAccountStatus(b));
      } else {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [mergedUsers, searchQuery, roleFilter, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = filteredAndSortedUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const selectedUser = useMemo(
    () => mergedUsers.find((u) => u.id === selectedUserId) ?? null,
    [mergedUsers, selectedUserId]
  );

  const selectedUserOrders = useMemo(
    () => (selectedUser ? orders.filter((o) => o.customerId === selectedUser.id) : []),
    [orders, selectedUser]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setEditForm({
      name: u.name,
      email: u.email,
      phone: u.phone ?? '',
      role: u.role,
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editForm.name.trim() || !editForm.email.trim()) {
      toast.error('Name and email are required.');
      return;
    }
    setUserOverrides((prev) => ({
      ...prev,
      [editingUser.id]: {
        ...prev[editingUser.id],
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        role: editingUser.id === currentUserId ? editingUser.role : editForm.role,
      },
    }));
    toast.success(`Updated ${editForm.name.trim()} (mock session).`);
    setEditingUser(null);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KPICard
          title="Total Users"
          value={stats.total}
          subtitle="All registered accounts"
          icon={<Users className="h-5 w-5" />}
          accent="navy"
        />
        <KPICard
          title="Active Users"
          value={stats.active}
          subtitle="Enabled accounts"
          icon={<UserCheck className="h-5 w-5" />}
          accent="green"
        />
        <KPICard
          title="Suspended Users"
          value={stats.suspended}
          subtitle="Restricted access"
          icon={<UserX className="h-5 w-5" />}
          accent="orange"
        />
        <KPICard
          title="New This Month"
          value={stats.newThisMonth}
          subtitle="Recent signups"
          icon={<UserPlus className="h-5 w-5" />}
          accent="gold"
        />
        <KPICard
          title="Customers / Staff"
          value={`${stats.customers} / ${stats.staff}`}
          subtitle="Customer vs internal ops"
          icon={<Shield className="h-5 w-5" />}
          accent="navy"
        />
      </div>

      {/* Toolbar: Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search name, email, or phone..."
            aria-label="Search users"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as typeof roleFilter);
              setCurrentPage(1);
            }}
            aria-label="Filter by role"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Roles</option>
            {Object.entries(ROLE_LABELS).map(([role, label]) => (
              <option key={role} value={role}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setCurrentPage(1);
            }}
            aria-label="Filter by account status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    User <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('role')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Role <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('createdAt')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Registered <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Status <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Last Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No users match your current search or filters.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const status = getAccountStatus(u);
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-orange-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-[#F97316]">
                            {u.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={u.avatar} alt={u.name} className="h-9 w-9 rounded-full object-cover" />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {u.name}
                              {isSelf && (
                                <span className="ml-1.5 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#F97316]">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {u.phone || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold">{ROLE_LABELS[u.role]}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={status}
                          label={status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : 'Inactive'}
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Not recorded'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(u.id)}
                            aria-label={`View details for ${u.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            aria-label={`Edit ${u.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isSelf && u.isActive) {
                                toast.error('You cannot suspend your own active admin account.');
                                return;
                              }
                              setPendingStatusUser(u);
                            }}
                            aria-label={u.isActive ? `Suspend ${u.name}` : `Activate ${u.name}`}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                              u.isActive
                                ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400'
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400'
                            }`}
                          >
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
          <span className="text-slate-500">
            Showing {filteredAndSortedUsers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filteredAndSortedUsers.length)} of {filteredAndSortedUsers.length} users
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
            <span className="px-2 font-semibold">
              Page {safePage} of {totalPages}
            </span>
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

      {/* User Details Drawer */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`User details for ${selectedUser.name}`}
        >
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-lg font-bold text-[#F97316]">
                  {selectedUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold">{selectedUser.name}</h3>
                  <p className="text-xs text-slate-500">{ROLE_LABELS[selectedUser.role]}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                aria-label="Close user details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-xs">
              <div className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <h4 className="font-bold uppercase tracking-wider text-slate-400">Profile & Contact</h4>
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <Mail className="h-3.5 w-3.5 text-slate-400" /> {selectedUser.email}
                </p>
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> {selectedUser.phone || 'Not provided'}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <h4 className="font-bold uppercase tracking-wider text-slate-400">Account & Activity</h4>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge
                    status={getAccountStatus(selectedUser)}
                    label={getAccountStatus(selectedUser)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Registered</span>
                  <span className="font-semibold">{formatDate(selectedUser.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Last Active</span>
                  <span className="font-semibold">
                    {selectedUser.lastLoginAt ? formatDateTime(selectedUser.lastLoginAt) : 'Not recorded'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <h4 className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
                  <ShoppingBag className="h-3.5 w-3.5" /> Order History Summary
                </h4>
                {selectedUserOrders.length === 0 ? (
                  <p className="text-slate-500">No orders associated with this account.</p>
                ) : (
                  <>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {selectedUserOrders.length} total orders •{' '}
                      {formatCurrency(selectedUserOrders.reduce((s, o) => s + o.total, 0))} spent
                    </p>
                    <div className="space-y-2 pt-1">
                      {selectedUserOrders.slice(0, 3).map((o) => (
                        <div key={o.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
                          <span>{o.orderNumber}</span>
                          <span className="font-bold">{formatCurrency(o.total)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit user ${editingUser.name}`}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold">Edit User Information</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold">Full Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Phone</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Role</label>
                <select
                  value={editForm.role}
                  disabled={editingUser.id === currentUserId}
                  onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
                >
                  {Object.entries(ROLE_LABELS).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                <Check className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Dialog for Activate/Suspend */}
      <ConfirmDialog
        open={Boolean(pendingStatusUser)}
        title={pendingStatusUser?.isActive ? 'Suspend User Account' : 'Activate User Account'}
        message={
          pendingStatusUser
            ? `Are you sure you want to ${pendingStatusUser.isActive ? 'suspend' : 'activate'} ${pendingStatusUser.name}?`
            : ''
        }
        confirmLabel={pendingStatusUser?.isActive ? 'Suspend' : 'Activate'}
        onCancel={() => setPendingStatusUser(null)}
        onConfirm={() => {
          if (pendingStatusUser) {
            onToggleUserActive(pendingStatusUser.id);
            setPendingStatusUser(null);
          }
        }}
      />
    </div>
  );
}
