'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  MessageSquareWarning,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/Modal';
import { ROLE_LABELS } from '@/constants';
import type {
  AuditLog,
  Order,
  OrderStatus,
  PaymentStatus,
  PlatformSettings,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/utils';

export type OperationsMode = 'orders' | 'complaints' | 'audit' | 'settings';
export type OrderPriority = 'critical' | 'high' | 'normal' | 'low';

interface SavedOrderFilter {
  name: string;
  search: string;
  status: 'all' | OrderStatus;
  priority: 'all' | OrderPriority;
  payment: 'all' | PaymentStatus;
  dateRange: 'all' | '7d' | '30d' | '90d';
}

interface SavedComplaintFilter {
  name: string;
  search: string;
  status: 'all' | TicketStatus;
  priority: 'all' | TicketPriority;
}

const ORDER_FILTERS_KEY = 'bitebridge_admin_saved_order_filters';
const COMPLAINT_FILTERS_KEY = 'bitebridge_admin_saved_complaint_filters';

function getOrderPriority(order: Order): OrderPriority {
  if (order.paymentStatus === 'failed') return 'critical';
  if (order.status === 'delivered' || order.status === 'cancelled') return 'low';
  if (order.status === 'pending' || order.status === 'on_the_way' || order.total >= 1000) return 'high';
  return 'normal';
}

const PRIORITY_BADGE_CLASSES: Record<OrderPriority, string> = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  high: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  normal: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const TICKET_PRIORITY_BADGE_CLASSES: Record<TicketPriority, string> = {
  urgent: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  high: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  medium: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

interface AdminOperationsSectionProps {
  mode: OperationsMode;
  adminId: string;
  adminName: string;
  orders: Order[];
  supportTickets: SupportTicket[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus, resolution?: string) => void;
  onAddTicketNote: (ticketId: string, message: string) => void;
  onUpdateSettings: (patch: Partial<PlatformSettings>) => void;
}

const PAGE_SIZE = 8;

export function AdminOperationsSection({
  mode,
  orders,
  supportTickets,
  auditLogs,
  settings,
  onUpdateTicketStatus,
  onAddTicketNote,
  onUpdateSettings,
}: AdminOperationsSectionProps) {
  // Orders state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderPriorityFilter, setOrderPriorityFilter] = useState<'all' | OrderPriority>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [orderSortAsc, setOrderSortAsc] = useState(false);
  const [orderPage, setOrderPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Complaints state
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | TicketStatus>('all');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState<'all' | TicketPriority>('all');
  const [ticketPriorityOverrides, setTicketPriorityOverrides] = useState<Record<string, TicketPriority>>({});
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState('');

  // Audit state
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('all');
  const [auditRoleFilter, setAuditRoleFilter] = useState<'all' | UserRole>('all');
  const [selectedAudit, setSelectedAudit] = useState<AuditLog | null>(null);

  // Settings state
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>(settings);
  const [confirmSettingsOpen, setConfirmSettingsOpen] = useState(false);

  // Saved filters state (persisted in localStorage safely)
  const [savedOrderFilters, setSavedOrderFilters] = useState<SavedOrderFilter[]>([]);
  const [savedComplaintFilters, setSavedComplaintFilters] = useState<SavedComplaintFilter[]>([]);
  const [savingFilterType, setSavingFilterType] = useState<'orders' | 'complaints' | null>(null);
  const [newFilterName, setNewFilterName] = useState('');

  useEffect(() => {
    try {
      const rawOrders = localStorage.getItem(ORDER_FILTERS_KEY);
      if (rawOrders) setSavedOrderFilters(JSON.parse(rawOrders));
      const rawComplaints = localStorage.getItem(COMPLAINT_FILTERS_KEY);
      if (rawComplaints) setSavedComplaintFilters(JSON.parse(rawComplaints));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistOrderFilters = (next: SavedOrderFilter[]) => {
    setSavedOrderFilters(next);
    try {
      localStorage.setItem(ORDER_FILTERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const persistComplaintFilters = (next: SavedComplaintFilter[]) => {
    setSavedComplaintFilters(next);
    try {
      localStorage.setItem(COMPLAINT_FILTERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSaveFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFilterName.trim();
    if (!trimmed || !savingFilterType) return;

    if (savingFilterType === 'orders') {
      if (savedOrderFilters.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) {
        toast.error('A saved order filter with this name already exists.');
        return;
      }
      persistOrderFilters([
        ...savedOrderFilters,
        {
          name: trimmed,
          search: orderSearch,
          status: orderStatusFilter,
          priority: orderPriorityFilter,
          payment: paymentStatusFilter,
          dateRange: orderDateFilter,
        },
      ]);
      toast.success(`Saved order filter "${trimmed}".`);
    } else {
      if (savedComplaintFilters.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) {
        toast.error('A saved complaint filter with this name already exists.');
        return;
      }
      persistComplaintFilters([
        ...savedComplaintFilters,
        {
          name: trimmed,
          search: ticketSearch,
          status: ticketStatusFilter,
          priority: ticketPriorityFilter,
        },
      ]);
      toast.success(`Saved complaint filter "${trimmed}".`);
    }
    setNewFilterName('');
    setSavingFilterType(null);
  };

  const opsStats = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'pending').length;
    const active = orders.filter((o) =>
      ['confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'on_the_way'].includes(o.status)
    ).length;
    const completed = orders.filter((o) => o.status === 'delivered').length;
    const cancelled = orders.filter((o) => o.status === 'cancelled').length;
    const openTickets = supportTickets.filter((t) => ['open', 'in_progress', 'waiting_customer'].includes(t.status)).length;
    const resolvedTickets = supportTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

    return {
      totalOrders: orders.length,
      pending,
      active,
      completed,
      cancelled,
      openTickets,
      resolvedTickets,
    };
  }, [orders, supportTickets]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
        if (orderPriorityFilter !== 'all' && getOrderPriority(o) !== orderPriorityFilter) return false;
        if (paymentStatusFilter !== 'all' && o.paymentStatus !== paymentStatusFilter) return false;
        if (orderDateFilter !== 'all') {
          const days = orderDateFilter === '7d' ? 7 : orderDateFilter === '30d' ? 30 : 90;
          const t = new Date(o.createdAt).getTime();
          if (!Number.isNaN(t) && t < Date.now() - days * 24 * 60 * 60 * 1000) return false;
        }
        if (q) {
          const match =
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.restaurantName.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return orderSortAsc ? cmp : -cmp;
      });
  }, [orders, orderSearch, orderStatusFilter, orderPriorityFilter, paymentStatusFilter, orderDateFilter, orderSortAsc]);

  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safeOrderPage = Math.min(orderPage, orderTotalPages);
  const pagedOrders = filteredOrders.slice((safeOrderPage - 1) * PAGE_SIZE, safeOrderPage * PAGE_SIZE);

  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return supportTickets.filter((t) => {
      const priority = ticketPriorityOverrides[t.id] ?? t.priority;
      if (ticketStatusFilter !== 'all' && t.status !== ticketStatusFilter) return false;
      if (ticketPriorityFilter !== 'all' && priority !== ticketPriorityFilter) return false;
      if (q) {
        const match =
          t.ticketNumber.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [supportTickets, ticketSearch, ticketStatusFilter, ticketPriorityFilter, ticketPriorityOverrides]);

  const selectedTicket = useMemo(
    () => supportTickets.find((t) => t.id === selectedTicketId) ?? null,
    [supportTickets, selectedTicketId]
  );

  const uniqueAuditActions = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.action))),
    [auditLogs]
  );

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (auditActionFilter !== 'all' && l.action !== auditActionFilter) return false;
      if (auditRoleFilter !== 'all' && l.actorRole !== auditRoleFilter) return false;
      if (q) {
        const match =
          l.details.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.targetType.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [auditLogs, auditSearch, auditActionFilter, auditRoleFilter]);

  return (
    <div className="space-y-6">
      {/* Operations Overview KPI Strip */}
      {mode !== 'settings' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Total Orders"
            value={opsStats.totalOrders}
            subtitle={`${opsStats.pending} pending • ${opsStats.active} active`}
            icon={<ShoppingBag className="h-5 w-5" />}
            accent="gold"
          />
          <KPICard
            title="Completed / Cancelled"
            value={`${opsStats.completed} / ${opsStats.cancelled}`}
            subtitle="Order lifecycle outcomes"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="green"
          />
          <KPICard
            title="Open Complaints"
            value={opsStats.openTickets}
            subtitle="Requires support action"
            icon={<MessageSquareWarning className="h-5 w-5" />}
            accent="orange"
          />
          <KPICard
            title="Resolved Complaints"
            value={opsStats.resolvedTickets}
            subtitle="Closed support tickets"
            icon={<Clock className="h-5 w-5" />}
            accent="navy"
          />
        </div>
      )}

      {/* 2. ORDER MONITORING */}
      {mode === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => {
                  setOrderSearch(e.target.value);
                  setOrderPage(1);
                }}
                placeholder="Search order ID, customer, restaurant..."
                aria-label="Search orders"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={orderStatusFilter}
                onChange={(e) => {
                  setOrderStatusFilter(e.target.value as typeof orderStatusFilter);
                  setOrderPage(1);
                }}
                aria-label="Filter by order status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Order Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="preparing">Preparing</option>
                <option value="on_the_way">On the way</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={orderPriorityFilter}
                onChange={(e) => {
                  setOrderPriorityFilter(e.target.value as typeof orderPriorityFilter);
                  setOrderPage(1);
                }}
                aria-label="Filter by order priority"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value as typeof paymentStatusFilter);
                  setOrderPage(1);
                }}
                aria-label="Filter by payment status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Payments</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
              <select
                value={orderDateFilter}
                onChange={(e) => {
                  setOrderDateFilter(e.target.value as typeof orderDateFilter);
                  setOrderPage(1);
                }}
                aria-label="Filter by date range"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Dates</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
              <button
                type="button"
                onClick={() => setSavingFilterType('orders')}
                className="rounded-xl bg-[#F97316] px-3 py-2 font-semibold text-white hover:bg-orange-600"
              >
                Save Filter
              </button>
              {(orderSearch || orderStatusFilter !== 'all' || orderPriorityFilter !== 'all' || paymentStatusFilter !== 'all' || orderDateFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderSearch('');
                    setOrderStatusFilter('all');
                    setOrderPriorityFilter('all');
                    setPaymentStatusFilter('all');
                    setOrderDateFilter('all');
                    setOrderPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {savedOrderFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Saved Filters:</span>
              {savedOrderFilters.map((f) => (
                <span
                  key={f.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSearch(f.search);
                      setOrderStatusFilter(f.status);
                      setOrderPriorityFilter(f.priority);
                      setPaymentStatusFilter(f.payment);
                      setOrderDateFilter(f.dateRange);
                      setOrderPage(1);
                    }}
                    className="hover:text-[#F97316]"
                  >
                    {f.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => persistOrderFilters(savedOrderFilters.filter((x) => x.name !== f.name))}
                    aria-label={`Delete saved filter ${f.name}`}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Restaurant</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setOrderSortAsc((s) => !s)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                      >
                        Created <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                        No orders match your filters.
                      </td>
                    </tr>
                  ) : (
                    pagedOrders.map((o) => {
                      const priority = getOrderPriority(o);
                      return (
                      <tr key={o.id} className="hover:bg-orange-50/30 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{o.orderNumber}</td>
                        <td className="px-4 py-3">{o.customerName}</td>
                        <td className="px-4 py-3">{o.restaurantName}</td>
                        <td className="px-4 py-3 font-semibold">{formatCurrency(o.total)}</td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${PRIORITY_BADGE_CLASSES[priority]}`}>
                            {priority}
                          </span>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} /></td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            <Eye className="inline h-3 w-3 mr-1" />View
                          </button>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
              <span className="text-slate-500">Page {safeOrderPage} of {orderTotalPages} ({filteredOrders.length} orders)</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeOrderPage <= 1}
                  onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safeOrderPage >= orderTotalPages}
                  onClick={() => setOrderPage((p) => Math.min(orderTotalPages, p + 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. COMPLAINTS MANAGEMENT */}
      {mode === 'complaints' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Search complaint ID, customer, subject..."
                aria-label="Search complaints"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={ticketPriorityFilter}
                onChange={(e) => setTicketPriorityFilter(e.target.value as typeof ticketPriorityFilter)}
                aria-label="Filter complaints by priority"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value as typeof ticketStatusFilter)}
                aria-label="Filter complaints by status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_customer">Waiting Customer</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <button
                type="button"
                onClick={() => setSavingFilterType('complaints')}
                className="rounded-xl bg-[#F97316] px-3 py-2 font-semibold text-white hover:bg-orange-600"
              >
                Save Filter
              </button>
              {(ticketSearch || ticketStatusFilter !== 'all' || ticketPriorityFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setTicketSearch('');
                    setTicketStatusFilter('all');
                    setTicketPriorityFilter('all');
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {savedComplaintFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Saved Filters:</span>
              {savedComplaintFilters.map((f) => (
                <span
                  key={f.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTicketSearch(f.search);
                      setTicketStatusFilter(f.status);
                      setTicketPriorityFilter(f.priority);
                    }}
                    className="hover:text-[#F97316]"
                  >
                    {f.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => persistComplaintFilters(savedComplaintFilters.filter((x) => x.name !== f.name))}
                    aria-label={`Delete saved filter ${f.name}`}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTickets.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                No complaints match your filters.
              </div>
            ) : (
              filteredTickets.map((t) => {
                const priority = ticketPriorityOverrides[t.id] ?? t.priority;
                return (
                  <div key={t.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-heading text-sm font-bold">{t.ticketNumber} • {t.subject}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {t.customerName} • {t.category.replace('_', ' ')} • {formatDate(t.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{t.description}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${TICKET_PRIORITY_BADGE_CLASSES[priority]}`}>
                        {priority}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(t.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700"
                        >
                          Manage
                        </button>
                        {t.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTicketStatus(t.id, 'resolved', 'Resolved by Super Admin');
                              toast.success(`${t.ticketNumber} marked as resolved.`);
                            }}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 4. AUDIT LOGS */}
      {mode === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileText className="h-4 w-4 text-[#F97316]" />
              <span>Frontend-simulated audit events (demo store)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search actor, action, details..."
                aria-label="Search audit logs"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
              />
              <select
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                aria-label="Filter by action type"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Actions</option>
                {uniqueAuditActions.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <select
                value={auditRoleFilter}
                onChange={(e) => setAuditRoleFilter(e.target.value as typeof auditRoleFilter)}
                aria-label="Filter by actor role"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Roles</option>
                {Object.entries(ROLE_LABELS).map(([role, label]) => (
                  <option key={role} value={role}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredAuditLogs.length === 0 ? (
              <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                No audit events match your filters.
              </div>
            ) : (
              filteredAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-2.5">
                    <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{log.action}</p>
                      <p className="text-slate-600 dark:text-slate-300">{log.details}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {log.actorName} ({ROLE_LABELS[log.actorRole]}) • {log.targetType} ({log.targetId})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">{formatDateTime(log.timestamp)}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedAudit(log)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold dark:border-slate-700"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. PLATFORM SETTINGS */}
      {mode === 'settings' && (
        <div className="max-w-2xl rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#F97316]" />
            <h3 className="font-heading text-base font-bold">Platform Configuration</h3>
          </div>
          <div className="grid gap-4 text-xs sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Platform Name</label>
              <input
                type="text"
                value={settingsForm.platformName}
                onChange={(e) => setSettingsForm({ ...settingsForm, platformName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Support Email</label>
              <input
                type="email"
                value={settingsForm.supportEmail}
                onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Default Delivery Fee (INR)</label>
              <input
                type="number"
                value={settingsForm.defaultDeliveryFee}
                onChange={(e) => setSettingsForm({ ...settingsForm, defaultDeliveryFee: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tax Rate (%)</label>
              <input
                type="number"
                value={settingsForm.defaultTaxRate}
                onChange={(e) => setSettingsForm({ ...settingsForm, defaultTaxRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold sm:col-span-2">
              <input
                type="checkbox"
                checked={settingsForm.maintenanceMode}
                onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
              />
              Maintenance Mode (restricts new customer checkouts)
            </label>
          </div>
          <button
            type="button"
            onClick={() => setConfirmSettingsOpen(true)}
            className="mt-5 rounded-xl bg-[#F97316] px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
          >
            Save Platform Settings
          </button>
        </div>
      )}

      {/* Order Details Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-heading text-base font-bold">Order {selectedOrder.orderNumber}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} aria-label="Close order details">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p><span className="text-slate-500">Customer:</span> {selectedOrder.customerName}</p>
              <p><span className="text-slate-500">Restaurant:</span> {selectedOrder.restaurantName}</p>
              <p><span className="text-slate-500">Total:</span> {formatCurrency(selectedOrder.total)}</p>
              <p><span className="text-slate-500">Created:</span> {formatDateTime(selectedOrder.createdAt)}</p>
              <div className="flex gap-2">
                <StatusBadge status={selectedOrder.status} />
                <StatusBadge status={selectedOrder.paymentStatus} />
              </div>
              <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                <p className="mb-2 font-bold">Items ({selectedOrder.items.length})</p>
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between py-1">
                    <span>{item.quantity}x {item.menuItemName}</span>
                    <span className="font-semibold">{formatCurrency(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complaint Details Drawer */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-heading text-base font-bold">{selectedTicket.ticketNumber}</h3>
              <button type="button" onClick={() => setSelectedTicketId(null)} aria-label="Close complaint drawer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-xs">
              <p className="font-semibold">{selectedTicket.subject}</p>
              <p className="text-slate-600 dark:text-slate-300">{selectedTicket.description}</p>
              <div>
                <label className="mb-1 block font-semibold">Assign Priority (Mock)</label>
                <select
                  value={ticketPriorityOverrides[selectedTicket.id] ?? selectedTicket.priority}
                  onChange={(e) => {
                    setTicketPriorityOverrides((p) => ({
                      ...p,
                      [selectedTicket.id]: e.target.value as TicketPriority,
                    }));
                    toast.success('Priority updated.');
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Add Internal Admin Note</label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800"
                  placeholder="Internal note..."
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!adminNote.trim()) return;
                    onAddTicketNote(selectedTicket.id, adminNote.trim());
                    setAdminNote('');
                    toast.success('Admin note added.');
                  }}
                  className="mt-2 rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-white dark:bg-slate-700"
                >
                  Add Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Event Details Modal */}
      {selectedAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold">Audit Event Details</h3>
              <button type="button" onClick={() => setSelectedAudit(null)} aria-label="Close audit details">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p><span className="text-slate-500">Action:</span> {selectedAudit.action}</p>
            <p><span className="text-slate-500">Actor:</span> {selectedAudit.actorName} ({ROLE_LABELS[selectedAudit.actorRole]})</p>
            <p><span className="text-slate-500">Resource:</span> {selectedAudit.targetType} / {selectedAudit.targetId}</p>
            <p><span className="text-slate-500">Timestamp:</span> {formatDateTime(selectedAudit.timestamp)}</p>
            <p className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">{selectedAudit.details}</p>
          </div>
        </div>
      )}

      {/* Save Filter Modal */}
      {savingFilterType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveFilter} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 text-xs shadow-2xl dark:bg-slate-900">
            <h3 className="font-heading text-base font-bold">
              Save {savingFilterType === 'orders' ? 'Order' : 'Complaint'} Filter
            </h3>
            <input
              type="text"
              required
              autoFocus
              value={newFilterName}
              onChange={(e) => setNewFilterName(e.target.value)}
              placeholder="Enter filter name..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSavingFilterType(null);
                  setNewFilterName('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#F97316] px-4 py-2 font-semibold text-white hover:bg-orange-600">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Settings */}
      <ConfirmDialog
        open={confirmSettingsOpen}
        title="Confirm Platform Settings"
        message="Apply updated platform configuration? Maintenance mode changes affect customer checkouts."
        confirmLabel="Save Settings"
        onCancel={() => setConfirmSettingsOpen(false)}
        onConfirm={() => {
          onUpdateSettings(settingsForm);
          setConfirmSettingsOpen(false);
          toast.success('Platform settings saved!');
        }}
      />
    </div>
  );
}
