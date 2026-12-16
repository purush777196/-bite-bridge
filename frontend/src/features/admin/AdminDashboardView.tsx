'use client';

import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bike,
  Check,
  FileText,
  IndianRupee,
  LayoutDashboard,
  MessageSquareWarning,
  Percent,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/Modal';
import { CategoryPieChart, RevenueAreaChart } from '@/components/charts/Charts';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import { ROLE_LABELS } from '@/constants';
import type { Order, Transaction, User, UserRole } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/utils';

const PLATFORM_SERIES = [
  { label: 'Jul', revenue: 320000 },
  { label: 'Aug', revenue: 385000 },
  { label: 'Sep', revenue: 410000 },
  { label: 'Oct', revenue: 495000 },
  { label: 'Nov', revenue: 540000 },
  { label: 'Dec', revenue: 625000 },
];

export function AdminDashboardView() {
  const { user } = useAuthStore();
  const {
    users,
    restaurants,
    deliveryPartners,
    orders,
    transactions,
    supportTickets,
    auditLogs,
    settings,
    toggleUserActive,
    verifyRestaurant,
    updateRestaurantCommission,
    verifyDeliveryPartner,
    updatePlatformSettings,
    broadcastPromoNotification,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'inactive'>('all');
  const [pendingStatusUser, setPendingStatusUser] = useState<User | null>(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [settingsForm, setSettingsForm] = useState(settings);

  const getUserAccountStatus = (u: User): 'active' | 'suspended' | 'inactive' =>
    u.accountStatus ?? (u.isActive ? 'active' : 'suspended');

  const activeUsersCount = users.filter((u) => getUserAccountStatus(u) === 'active').length;
  const suspendedUsersCount = users.filter((u) => getUserAccountStatus(u) === 'suspended').length;
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter !== 'all' && getUserAccountStatus(u) !== statusFilter) return false;
    return true;
  });

  const customers = users.filter((u) => u.role === 'customer');
  const staffUsers = users.filter((u) => !['customer', 'delivery-partner'].includes(u.role));
  const pendingRestaurants = restaurants.filter((r) => !r.isVerified);
  const unverifiedPartners = deliveryPartners.filter((p) => !p.isVerified);
  const totalRevenue = transactions.filter((t) => t.status === 'completed').reduce((s, t) => s + t.amount, 0);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Platform Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'users', label: 'User Management', icon: <Users className="h-4 w-4" />, badge: users.length },
    { id: 'customers', label: 'Customers', icon: <Users className="h-4 w-4" /> },
    { id: 'restaurants', label: 'Restaurants & Approvals', icon: <Store className="h-4 w-4" />, badge: pendingRestaurants.length },
    { id: 'partners', label: 'Partner Verification', icon: <Bike className="h-4 w-4" />, badge: unverifiedPartners.length },
    { id: 'roles', label: 'Staff & Permissions', icon: <Shield className="h-4 w-4" /> },
    { id: 'orders', label: 'Order & Txn Monitor', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'commissions', label: 'Commissions', icon: <Percent className="h-4 w-4" /> },
    { id: 'complaints', label: 'Complaints', icon: <MessageSquareWarning className="h-4 w-4" /> },
    { id: 'notifications', label: 'Platform Alerts', icon: <Bell className="h-4 w-4" /> },
    { id: 'audit', label: 'Audit Logs', icon: <FileText className="h-4 w-4" /> },
    { id: 'analytics', label: 'Platform Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'System Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const userCols: Column<User>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">
            {u.name}
            {u.id === user?.id && (
              <span className="ml-2 rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#F97316]">
                You
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (u) => <span className="text-xs font-semibold">{ROLE_LABELS[u.role]}</span> },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (u) => <span className="text-xs text-slate-500">{formatDate(u.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => {
        const status = getUserAccountStatus(u);
        return (
          <StatusBadge
            status={status}
            label={status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : 'Inactive'}
          />
        );
      },
    },
    {
      key: 'action',
      header: 'Control',
      render: (u) => {
        const isSelf = u.id === user?.id;
        return (
          <button
            type="button"
            onClick={() => {
              if (isSelf && u.isActive) {
                toast.error('You cannot suspend your own administrator account.');
                return;
              }
              setPendingStatusUser(u);
            }}
            className={`rounded-lg px-3 py-1 text-xs font-bold text-white transition ${
              isSelf && u.isActive
                ? 'cursor-not-allowed bg-slate-400'
                : u.isActive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#16A34A] hover:bg-[#15803D]'
            }`}
          >
            {u.isActive ? 'Suspend' : 'Reactivate'}
          </button>
        );
      },
    },
  ];

  const orderCols: Column<Order>[] = [
    { key: 'orderNumber', header: 'Order', render: (o) => <span className="font-bold">{o.orderNumber}</span> },
    { key: 'total', header: 'Total', render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: 'status', header: 'Order Status', render: (o) => <StatusBadge status={o.status} /> },
    { key: 'payment', header: 'Payment', render: (o) => <StatusBadge status={o.paymentStatus} /> },
  ];

  const txnCols: Column<Transaction>[] = [
    { key: 'orderNumber', header: 'Order', render: (t) => <span className="font-bold">{t.orderNumber}</span> },
    { key: 'type', header: 'Type', render: (t) => <span className="text-xs capitalize">{t.type.replace('_', ' ')}</span> },
    { key: 'amount', header: 'Amount', render: (t) => <span className="font-bold">{formatCurrency(t.amount)}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <DashboardLayout
      requiredRole="admin"
      title="Super Admin Command Center"
      subtitle="Full governance across customers, restaurants, fleet KYC, commissions, and platform configuration."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KPICard title="Customers" value={customers.length} subtitle="Active accounts" icon={<Users className="h-5 w-5" />} accent="navy" />
        <KPICard title="Restaurants" value={restaurants.length} subtitle={`${pendingRestaurants.length} pending KYC`} icon={<Store className="h-5 w-5" />} accent="orange" />
        <KPICard title="Delivery Partners" value={deliveryPartners.length} subtitle={`${unverifiedPartners.length} awaiting KYC`} icon={<Bike className="h-5 w-5" />} accent="green" />
        <KPICard title="Total Orders" value={orders.length} subtitle="Across all kitchens" icon={<ShoppingBag className="h-5 w-5" />} accent="gold" />
        <KPICard title="Platform Revenue" value={formatCurrency(totalRevenue)} subtitle="Gross processed INR" icon={<IndianRupee className="h-5 w-5" />} accent="green" />
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Platform GMV Growth (INR)</h2>
            <RevenueAreaChart data={PLATFORM_SERIES} />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Ecosystem Breakdown</h2>
            <CategoryPieChart
              data={[
                { name: 'Customers', value: customers.length * 10 },
                { name: 'Restaurants', value: restaurants.length * 10 },
                { name: 'Delivery Fleet', value: deliveryPartners.length * 10 },
                { name: 'Internal Ops', value: staffUsers.length * 5 },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <KPICard title="Total Users" value={users.length} subtitle="All demo accounts" icon={<Users className="h-5 w-5" />} accent="navy" />
            <KPICard title="Active Users" value={activeUsersCount} subtitle="Enabled in demo store" icon={<Check className="h-5 w-5" />} accent="green" />
            <KPICard title="Suspended Users" value={suspendedUsersCount} subtitle="Demo suspended status" icon={<X className="h-5 w-5" />} accent="orange" />
          </div>

          <DataTable
            data={filteredUsers}
            columns={userCols}
            rowKey={(u) => u.id}
            searchPlaceholder="Search by name or email..."
            searchFilter={(u, q) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)}
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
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
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  aria-label="Filter by account status"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            }
          />
        </div>
      )}

      {activeTab === 'customers' && (
        <DataTable
          data={customers}
          columns={userCols}
          rowKey={(u) => u.id}
          searchPlaceholder="Search customer name or email..."
          searchFilter={(u, q) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)}
        />
      )}

      {activeTab === 'restaurants' && (
        <div className="space-y-4">
          {restaurants.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-base font-bold">{r.name}</h3>
                  <StatusBadge status={r.isVerified ? 'approved' : 'pending'} label={r.isVerified ? 'Verified' : 'Pending Approval'} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {r.address.city} • {r.cuisine.join(', ')} • Commission {r.commissionRate}%
                </p>
              </div>
              <div className="flex gap-2">
                {!r.isVerified ? (
                  <button
                    type="button"
                    onClick={() => {
                      verifyRestaurant(r.id, true, user?.id ?? 'user-admin-1');
                      toast.success(`Approved ${r.name}!`);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve Partner
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      verifyRestaurant(r.id, false, user?.id ?? 'user-admin-1');
                      toast.warning(`Revoked verification for ${r.name}`);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" /> Suspend
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'partners' && (
        <div className="grid gap-4 md:grid-cols-3">
          {deliveryPartners.map((p) => {
            const pUser = users.find((u) => u.id === p.userId);
            return (
              <div key={p.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-heading text-base font-bold">{pUser?.name ?? p.id}</h3>
                    <p className="text-xs text-slate-500">{p.vehicleNumber} • {p.licenseNumber}</p>
                  </div>
                  <StatusBadge status={p.isVerified ? 'approved' : 'pending'} label={p.isVerified ? 'KYC Verified' : 'Pending KYC'} />
                </div>
                <p className="mt-3 text-xs text-slate-500">Documents submitted: {p.documents.length}</p>
                <button
                  type="button"
                  onClick={() => {
                    verifyDeliveryPartner(p.id, !p.isVerified, user?.id ?? 'user-admin-1');
                    toast.success(`Updated KYC status for ${pUser?.name ?? p.id}`);
                  }}
                  className={`mt-4 w-full rounded-xl py-2 text-xs font-bold text-white ${p.isVerified ? 'bg-slate-600' : 'bg-[#16A34A]'}`}
                >
                  {p.isVerified ? 'Revoke Verification' : 'Verify Documents & Approve'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-6">
          <DataTable
            data={staffUsers}
            columns={userCols}
            rowKey={(u) => u.id}
            searchPlaceholder="Search staff member..."
            searchFilter={(u, q) => u.name.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)}
          />
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-heading text-base font-bold">Role & Permission Matrix</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              {Object.entries(ROLE_LABELS).map(([role, label]) => (
                <div key={role} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <p className="font-bold text-[#F97316]">{label}</p>
                  <p className="mt-1 text-slate-500">Route: /{role} • Guarded Session Access</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 font-heading text-base font-bold">Live Orders Monitor</h2>
            <DataTable data={orders} columns={orderCols} rowKey={(o) => o.id} />
          </div>
          <div>
            <h2 className="mb-3 font-heading text-base font-bold">Recent Transactions</h2>
            <DataTable data={transactions} columns={txnCols} rowKey={(t) => t.id} />
          </div>
        </div>
      )}

      {activeTab === 'commissions' && (
        <div className="grid gap-4 md:grid-cols-2">
          {restaurants.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h3 className="font-heading text-sm font-bold">{r.name}</h3>
                <p className="text-xs text-slate-500">Current Rate: {r.commissionRate}%</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={35}
                  defaultValue={r.commissionRate}
                  onBlur={(e) => {
                    const rate = Number(e.target.value);
                    if (rate >= 5 && rate <= 35 && rate !== r.commissionRate) {
                      updateRestaurantCommission(r.id, rate, user?.id ?? 'user-admin-1');
                      toast.success(`Updated ${r.name} commission to ${rate}%`);
                    }
                  }}
                  className="w-20 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
                />
                <span className="text-xs font-bold">%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="space-y-3">
          {supportTickets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{t.ticketNumber}</span>
                  <StatusBadge status={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-1 text-sm font-medium">{t.subject}</p>
                <p className="text-xs text-slate-500">{t.customerName} • {t.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="max-w-lg rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Broadcast Platform Notification</h2>
          <input
            placeholder="Notification Title"
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <textarea
            rows={3}
            placeholder="Alert message..."
            value={notifBody}
            onChange={(e) => setNotifBody(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => {
              if (!notifTitle || !notifBody) return;
              broadcastPromoNotification(notifTitle, notifBody);
              setNotifTitle('');
              setNotifBody('');
              toast.success('Platform notification broadcasted!');
            }}
            className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
          >
            Send Broadcast
          </button>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <div key={log.id} className="flex items-start justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <Activity className="mt-0.5 h-4 w-4 text-[#F97316]" />
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{log.action}</p>
                  <p className="text-slate-600 dark:text-slate-300">{log.details}</p>
                  <p className="mt-1 text-slate-400">By {log.actorName} ({log.actorRole}) • IP {log.ipAddress}</p>
                </div>
              </div>
              <span className="shrink-0 text-slate-400">{formatDateTime(log.timestamp)}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 font-heading text-base font-bold">6-Month Platform Revenue Trajectory</h2>
          <RevenueAreaChart data={PLATFORM_SERIES} height={300} />
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-xl rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">System Settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Default Commission (%)</label>
              <input
                type="number"
                value={settingsForm.defaultCommissionRate}
                onChange={(e) => setSettingsForm({ ...settingsForm, defaultCommissionRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">GST Rate (%)</label>
              <input
                type="number"
                value={settingsForm.gstRate}
                onChange={(e) => setSettingsForm({ ...settingsForm, gstRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settingsForm.maintenanceMode}
              onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
              className="accent-[#F97316]"
            />
            Enable Platform Maintenance Banner
          </label>
          <button
            type="button"
            onClick={() => {
              updatePlatformSettings(settingsForm, user?.id ?? 'user-admin-1');
              toast.success('System settings saved!');
            }}
            className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
          >
            Save System Config
          </button>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingStatusUser)}
        onClose={() => setPendingStatusUser(null)}
        title={pendingStatusUser?.isActive ? 'Suspend Demo Account?' : 'Reactivate Demo Account?'}
        description={
          pendingStatusUser
            ? `${pendingStatusUser.isActive ? 'Suspend' : 'Reactivate'} ${pendingStatusUser.name} (${pendingStatusUser.email}) in the demo store? Note: Demo status changes do not enforce backend authentication.`
            : ''
        }
        confirmLabel={pendingStatusUser?.isActive ? 'Confirm Suspend' : 'Confirm Reactivate'}
        variant={pendingStatusUser?.isActive ? 'danger' : 'primary'}
        onConfirm={() => {
          if (!pendingStatusUser) return;
          const res = toggleUserActive(pendingStatusUser.id, user?.id ?? 'user-admin-1');
          if (res.ok) toast.success(res.message);
          else toast.error(res.message);
        }}
      />
    </DashboardLayout>
  );
}
