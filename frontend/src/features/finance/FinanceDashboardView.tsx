'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  Percent,
  Receipt,
  RotateCcw,
  Settings,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { MultiLineChart, RevenueAreaChart } from '@/components/charts/Charts';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type { Transaction } from '@/types';
import { exportToCSV, formatCurrency, formatDateTime } from '@/utils';

const FINANCE_SERIES = [
  { label: 'Week 1', revenue: 124000, commission: 22320, payouts: 91000 },
  { label: 'Week 2', revenue: 148000, commission: 26640, payouts: 109000 },
  { label: 'Week 3', revenue: 162500, commission: 29250, payouts: 118500 },
  { label: 'Week 4', revenue: 189400, commission: 34092, payouts: 138000 },
];

export function FinanceDashboardView() {
  const { user } = useAuthStore();
  const {
    transactions,
    settlements,
    payouts,
    refunds,
    invoices,
    restaurants,
    deliveryPartners,
    users,
    settings,
    processSettlement,
    processPayout,
    updateRefundStatus,
    updatePlatformSettings,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [txnStatusFilter, setTxnStatusFilter] = useState<'all' | 'completed' | 'failed' | 'pending'>('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [gstRate, setGstRate] = useState(settings.gstRate);

  const successfulTxns = transactions.filter((t) => t.status === 'completed');
  const failedTxns = transactions.filter((t) => t.status === 'failed');
  const pendingTxns = transactions.filter((t) => t.status === 'pending');

  const filteredTxns = useMemo(() => {
    if (txnStatusFilter === 'all') return transactions;
    return transactions.filter((t) => t.status === txnStatusFilter);
  }, [transactions, txnStatusFilter]);

  const grossVolume = successfulTxns.reduce((s, t) => s + t.amount, 0);
  const totalCommission = successfulTxns.reduce((s, t) => s + (t.commissionAmount ?? Math.round(t.amount * 0.18)), 0);
  const totalGst = Math.round(grossVolume * (settings.gstRate / 100));

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Financial Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <ArrowLeftRight className="h-4 w-4" /> },
    { id: 'settlements', label: 'Restaurant Settlements', icon: <Building2 className="h-4 w-4" />, badge: settlements.filter((s) => s.status !== 'completed').length },
    { id: 'payouts', label: 'Rider Payouts', icon: <Wallet className="h-4 w-4" />, badge: payouts.filter((p) => p.status !== 'completed').length },
    { id: 'refunds', label: 'Refunds', icon: <RotateCcw className="h-4 w-4" />, badge: refunds.filter((r) => r.status === 'requested').length },
    { id: 'gst', label: 'Invoices & GST', icon: <Receipt className="h-4 w-4" /> },
    { id: 'reconciliation', label: 'Reconciliation', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'settings', label: 'Finance Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const txnColumns: Column<Transaction>[] = [
    {
      key: 'orderNumber',
      header: 'Order / Payment ID',
      render: (t) => (
        <div>
          <p className="font-bold">{t.orderNumber}</p>
          <p className="font-mono text-[11px] text-slate-400">{t.paymentId ?? t.id}</p>
        </div>
      ),
    },
    { key: 'method', header: 'Method', render: (t) => <span className="uppercase text-xs font-bold">{t.paymentMethod}</span> },
    { key: 'amount', header: 'Amount (INR)', render: (t) => <span className="font-bold">{formatCurrency(t.amount)}</span> },
    { key: 'commission', header: 'Commission', render: (t) => <span className="text-xs text-[#16A34A]">{formatCurrency(t.commissionAmount ?? 0)}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    { key: 'date', header: 'Date', render: (t) => <span className="text-xs text-slate-500">{formatDateTime(t.createdAt)}</span> },
  ];

  return (
    <DashboardLayout
      requiredRole="finance"
      title="Finance & INR Treasury"
      subtitle="Monitor UPI/Card/Wallet settlements, rider payouts, GST invoices, and automated reconciliation."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerActions={
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            aria-label="Date range filter"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Quarter</option>
          </select>
          <button
            type="button"
            onClick={() => {
              exportToCSV(
                `bitebridge-finance-${dateRange}.csv`,
                transactions.map((t) => ({
                  id: t.id,
                  orderNumber: t.orderNumber,
                  type: t.type,
                  method: t.paymentMethod,
                  amountINR: t.amount,
                  commissionINR: t.commissionAmount ?? 0,
                  status: t.status,
                  createdAt: t.createdAt,
                }))
              );
              toast.success('Exported INR ledger CSV!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Processed Volume" value={formatCurrency(grossVolume)} trend={{ value: '+18.4% MoM', positive: true }} icon={<IndianRupee className="h-5 w-5" />} accent="green" />
        <KPICard title="Platform Commission" value={formatCurrency(totalCommission)} subtitle="Avg 18% take rate" icon={<Percent className="h-5 w-5" />} accent="orange" />
        <KPICard title="Pending Payments" value={pendingTxns.length} subtitle={`${failedTxns.length} failed`} icon={<ArrowLeftRight className="h-5 w-5" />} accent="gold" />
        <KPICard title={`GST Collected (${settings.gstRate}%)`} value={formatCurrency(totalGst)} subtitle="Ready for GSTR-1" icon={<Receipt className="h-5 w-5" />} accent="navy" />
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Revenue vs Commission & Payouts (INR)</h2>
            <MultiLineChart
              data={FINANCE_SERIES}
              lines={[
                { dataKey: 'revenue', name: 'Gross GMV', color: '#F97316' },
                { dataKey: 'payouts', name: 'Net Payouts', color: '#16A34A' },
                { dataKey: 'commission', name: 'Commission', color: '#0EA5E9' },
              ]}
            />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Commission Revenue Curve</h2>
            <RevenueAreaChart data={FINANCE_SERIES} dataKey="commission" color="#16A34A" />
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'completed', 'pending', 'failed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTxnStatusFilter(s)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize ${
                  txnStatusFilter === s ? 'bg-[#F97316] text-white' : 'bg-white border border-orange-100 dark:bg-slate-900 dark:border-slate-800'
                }`}
              >
                {s === 'completed' ? 'Successful' : s}
              </button>
            ))}
          </div>
          <DataTable
            data={filteredTxns}
            columns={txnColumns}
            rowKey={(t) => t.id}
            searchPlaceholder="Search order or payment ID..."
            searchFilter={(t, q) => t.orderNumber.toLowerCase().includes(q) || (t.paymentId ?? '').toLowerCase().includes(q)}
          />
        </div>
      )}

      {activeTab === 'settlements' && (
        <div className="space-y-4">
          {settlements.map((s) => {
            const rest = restaurants.find((r) => r.id === s.restaurantId);
            return (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-base font-bold">{rest?.name ?? s.restaurantId}</h3>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Period: {s.periodStart} to {s.periodEnd} • {s.totalOrders} orders • Gross {formatCurrency(s.grossAmount)} • Commission {formatCurrency(s.commissionAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Net Payable</p>
                    <p className="font-heading text-lg font-bold text-[#16A34A]">{formatCurrency(s.netAmount)}</p>
                  </div>
                  {s.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => {
                        processSettlement(s.id, user?.id ?? 'user-finance-1');
                        toast.success(`Disbursed ${formatCurrency(s.netAmount)} to ${rest?.name}`);
                      }}
                      className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white"
                    >
                      Disburse Now
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'payouts' && (
        <div className="space-y-4">
          {payouts.map((p) => {
            const dp = deliveryPartners.find((d) => d.id === p.deliveryPartnerId);
            const u = users.find((usr) => usr.id === dp?.userId);
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-base font-bold">{u?.name ?? p.deliveryPartnerId}</h3>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {p.periodStart} to {p.periodEnd} • {p.totalDeliveries} deliveries • Tips {formatCurrency(p.tips)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-heading text-lg font-bold text-[#F97316]">{formatCurrency(p.netAmount)}</span>
                  {p.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => {
                        processPayout(p.id, user?.id ?? 'user-finance-1');
                        toast.success(`Paid ${formatCurrency(p.netAmount)} to ${u?.name}`);
                      }}
                      className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
                    >
                      Release Payout
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'refunds' && (
        <div className="space-y-4">
          {refunds.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-heading text-sm font-bold">Refund #{r.id}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Order {r.orderId} • Reason: {r.reason.replaceAll('_', ' ')} • Requested {formatDateTime(r.requestedAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-heading text-base font-bold">{formatCurrency(r.amount)}</span>
                {r.status === 'requested' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        updateRefundStatus(r.id, 'completed', user?.id ?? 'user-finance-1');
                        toast.success(`Refund ${r.id} approved & processed!`);
                      }}
                      className="rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateRefundStatus(r.id, 'rejected', user?.id ?? 'user-finance-1', 'Insufficient evidence');
                        toast.info(`Refund ${r.id} rejected`);
                      }}
                      className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'gst' && (
        <div className="space-y-4">
          {invoices.map((inv) => (
            <div key={inv.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{inv.invoiceNumber}</span>
                  <StatusBadge status={inv.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{inv.entityName} • {inv.period}</p>
              </div>
              <div className="text-right text-xs">
                <p className="text-slate-500">Taxable {formatCurrency(inv.subtotal)} + GST {formatCurrency(inv.gstAmount)}</p>
                <p className="font-heading text-base font-bold">{formatCurrency(inv.totalAmount)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'reconciliation' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold">Daily Ledger Reconciliation</h2>
              <p className="text-xs text-slate-500">Matches gateway payment captures against order subtotals, GST, and commission.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4" /> 100% Matched ({successfulTxns.length} Txns)
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Gateway Captured</p>
              <p className="mt-1 font-heading text-xl font-bold">{formatCurrency(grossVolume)}</p>
            </div>
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Platform Commission</p>
              <p className="mt-1 font-heading text-xl font-bold">{formatCurrency(totalCommission)}</p>
            </div>
            <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Unreconciled Variance</p>
              <p className="mt-1 font-heading text-xl font-bold text-[#16A34A]">₹0</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-md rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Tax & Settlement Settings</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">GST Percentage (%)</label>
            <input
              type="number"
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              updatePlatformSettings({ gstRate }, user?.id ?? 'user-finance-1');
              toast.success('Finance tax configuration saved!');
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
