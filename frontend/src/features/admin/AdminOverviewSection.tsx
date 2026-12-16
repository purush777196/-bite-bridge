'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Bike,
  Calendar,
  CheckCircle2,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CategoryPieChart,
  MultiLineChart,
  OrdersBarChart,
  RevenueAreaChart,
} from '@/components/charts/Charts';
import { EmptyState, ErrorState, KPICard, LoadingSkeleton } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type {
  AuditLog,
  DeliveryPartner,
  Order,
  Refund,
  Restaurant,
  Transaction,
  User,
} from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/utils';

export type DateRangeOption = 'today' | '7d' | '30d' | 'this_month' | 'custom';

interface AdminOverviewSectionProps {
  adminName?: string;
  users: User[];
  restaurants: Restaurant[];
  deliveryPartners: DeliveryPartner[];
  orders: Order[];
  transactions: Transaction[];
  refunds?: Refund[];
  auditLogs: AuditLog[];
  onNavigateTab: (tabId: string) => void;
}

const DATE_RANGE_LABELS: Record<DateRangeOption, string> = {
  today: 'Today',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  this_month: 'This Month',
  custom: 'Custom Range',
};

function isWithinDateRange(
  isoDate: string,
  range: DateRangeOption,
  referenceNow: number,
  customStart: string,
  customEnd: string
): boolean {
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return true;

  if (range === 'today') {
    const ref = new Date(referenceNow);
    const d = new Date(parsed);
    return (
      d.getFullYear() === ref.getFullYear() &&
      d.getMonth() === ref.getMonth() &&
      d.getDate() === ref.getDate()
    );
  }
  if (range === '7d') {
    return parsed >= referenceNow - 7 * 24 * 60 * 60 * 1000;
  }
  if (range === '30d') {
    return parsed >= referenceNow - 30 * 24 * 60 * 60 * 1000;
  }
  if (range === 'this_month') {
    const ref = new Date(referenceNow);
    const d = new Date(parsed);
    return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
  }
  if (range === 'custom') {
    if (customStart) {
      const startMs = new Date(`${customStart}T00:00:00`).getTime();
      if (!Number.isNaN(startMs) && parsed < startMs) return false;
    }
    if (customEnd) {
      const endMs = new Date(`${customEnd}T23:59:59.999`).getTime();
      if (!Number.isNaN(endMs) && parsed > endMs) return false;
    }
    return true;
  }
  return true;
}

function getPreviousPeriodBounds(
  range: DateRangeOption,
  referenceNow: number,
  customStart: string,
  customEnd: string
): { start: number; end: number } | null {
  const DAY = 24 * 60 * 60 * 1000;
  if (range === 'today') {
    const ref = new Date(referenceNow);
    const startOfToday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
    return { start: startOfToday - DAY, end: startOfToday - 1 };
  }
  if (range === '7d') {
    return { start: referenceNow - 14 * DAY, end: referenceNow - 7 * DAY - 1 };
  }
  if (range === '30d') {
    return { start: referenceNow - 60 * DAY, end: referenceNow - 30 * DAY - 1 };
  }
  if (range === 'this_month') {
    const ref = new Date(referenceNow);
    const startOfThisMonth = new Date(ref.getFullYear(), ref.getMonth(), 1).getTime();
    const startOfPrevMonth = new Date(ref.getFullYear(), ref.getMonth() - 1, 1).getTime();
    return { start: startOfPrevMonth, end: startOfThisMonth - 1 };
  }
  if (range === 'custom' && customStart && customEnd && customStart <= customEnd) {
    const startMs = new Date(`${customStart}T00:00:00`).getTime();
    const endMs = new Date(`${customEnd}T23:59:59.999`).getTime();
    const span = endMs - startMs + 1;
    return { start: startMs - span, end: startMs - 1 };
  }
  return null;
}

function getComparisonSubtitle(
  current: number,
  previous: number | null,
  formatPrev: (v: number) => string = (v) => String(v)
): string {
  if (previous === null) return 'Comparison unavailable';
  if (previous === 0) {
    return current === 0 ? '0% vs 0 prev' : `New (0 prev)`;
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const arrow = pct > 0 ? '↑' : pct < 0 ? '↓' : '→';
  return `${arrow} ${Math.abs(pct)}% vs ${formatPrev(previous)} prev`;
}

export function AdminOverviewSection({
  adminName,
  users,
  restaurants,
  deliveryPartners,
  orders,
  transactions,
  refunds = [],
  auditLogs,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [statusChartFilter, setStatusChartFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [topRestSort, setTopRestSort] = useState<'orders' | 'revenue' | 'rating'>('orders');
  const [topPartnerSort, setTopPartnerSort] = useState<'completed' | 'rating' | 'active'>('completed');
  const [alertTab, setAlertTab] = useState<'all' | 'awaiting' | 'unassigned'>('all');
  const [miniRevRange, setMiniRevRange] = useState<'7d' | '30d' | 'this_month'>('30d');
  const [custGrowthRange, setCustGrowthRange] = useState<'7d' | '30d' | 'this_month'>('30d');
  const [comparedRestaurantIds, setComparedRestaurantIds] = useState<string[]>(() =>
    restaurants.slice(0, 2).map((r) => r.id)
  );
  const [cuisineSort, setCuisineSort] = useState<'orders' | 'revenue'>('orders');
  const [peakDayFilter, setPeakDayFilter] = useState<'all' | 'weekday' | 'weekend'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Use the latest timestamp across mock records as reference so date filters work deterministically on mock data
  const referenceNow = useMemo(() => {
    const timestamps = [
      ...orders.map((o) => new Date(o.createdAt).getTime()),
      ...users.map((u) => new Date(u.createdAt).getTime()),
      ...transactions.map((t) => new Date(t.createdAt).getTime()),
    ].filter((t) => !Number.isNaN(t));
    return timestamps.length > 0 ? Math.max(...timestamps) : Date.now();
  }, [orders, users, transactions]);

  const isInvalidCustomRange =
    dateRange === 'custom' && Boolean(customStart && customEnd && customStart > customEnd);

  const filteredOrders = useMemo(
    () =>
      isInvalidCustomRange
        ? []
        : orders.filter((o) => isWithinDateRange(o.createdAt, dateRange, referenceNow, customStart, customEnd)),
    [orders, dateRange, referenceNow, customStart, customEnd, isInvalidCustomRange]
  );

  const filteredTransactions = useMemo(
    () =>
      isInvalidCustomRange
        ? []
        : transactions.filter((t) =>
            isWithinDateRange(t.createdAt, dateRange, referenceNow, customStart, customEnd)
          ),
    [transactions, dateRange, referenceNow, customStart, customEnd, isInvalidCustomRange]
  );

  const filteredUsers = useMemo(
    () =>
      isInvalidCustomRange
        ? []
        : users.filter((u) => isWithinDateRange(u.createdAt, dateRange, referenceNow, customStart, customEnd)),
    [users, dateRange, referenceNow, customStart, customEnd, isInvalidCustomRange]
  );

  const customers = useMemo(
    () => filteredUsers.filter((u) => u.role === 'customer'),
    [filteredUsers]
  );

  const activeRestaurants = useMemo(
    () => restaurants.filter((r) => r.isVerified && r.isOpen),
    [restaurants]
  );

  const successfulDeliveries = useMemo(
    () => filteredOrders.filter((o) => o.status === 'delivered').length,
    [filteredOrders]
  );

  const totalRevenue = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.status === 'completed')
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const prevBounds = useMemo(
    () => (isInvalidCustomRange ? null : getPreviousPeriodBounds(dateRange, referenceNow, customStart, customEnd)),
    [dateRange, referenceNow, customStart, customEnd, isInvalidCustomRange]
  );

  const prevMetrics = useMemo(() => {
    if (!prevBounds) {
      return { orders: null, customers: null, deliveries: null, revenue: null };
    }
    const inPrev = (iso: string) => {
      const t = new Date(iso).getTime();
      return !Number.isNaN(t) && t >= prevBounds.start && t <= prevBounds.end;
    };
    const prevOrders = orders.filter((o) => inPrev(o.createdAt));
    const prevUsers = users.filter((u) => u.role === 'customer' && inPrev(u.createdAt));
    const prevDeliveries = prevOrders.filter((o) => o.status === 'delivered').length;
    const prevRevenue = transactions
      .filter((t) => t.status === 'completed' && inPrev(t.createdAt))
      .reduce((s, t) => s + t.amount, 0);

    return {
      orders: prevOrders.length,
      customers: prevUsers.length,
      deliveries: prevDeliveries,
      revenue: prevRevenue,
    };
  }, [prevBounds, orders, users, transactions]);

  const ordersTrendData = useMemo(() => {
    const buckets = new Map<string, { label: string; orders: number; revenue: number }>();
    const sorted = [...filteredOrders].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const order of sorted) {
      if (statusChartFilter === 'active' && ['delivered', 'cancelled'].includes(order.status)) {
        continue;
      }
      if (statusChartFilter === 'completed' && order.status !== 'delivered') {
        continue;
      }
      const label = formatDate(order.createdAt);
      const existing = buckets.get(label) ?? { label, orders: 0, revenue: 0 };
      existing.orders += 1;
      existing.revenue += order.total;
      buckets.set(label, existing);
    }
    return Array.from(buckets.values());
  }, [filteredOrders, statusChartFilter]);

  const orderStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of filteredOrders) {
      const key = order.status.replace(/_/g, ' ');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [filteredOrders]);

  const restaurantPerformanceData = useMemo(() => {
    const perf = new Map<string, { label: string; orders: number }>();
    for (const r of restaurants) {
      perf.set(r.id, { label: r.name.split(' ').slice(0, 2).join(' '), orders: 0 });
    }
    for (const order of filteredOrders) {
      const entry = perf.get(order.restaurantId);
      if (entry) {
        entry.orders += 1;
      }
    }
    return Array.from(perf.values())
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 6);
  }, [restaurants, filteredOrders]);

  const topRestaurants = useMemo(() => {
    const agg = new Map<string, { orders: number; revenue: number }>();
    for (const o of filteredOrders) {
      const cur = agg.get(o.restaurantId) ?? { orders: 0, revenue: 0 };
      cur.orders += 1;
      cur.revenue += o.total;
      agg.set(o.restaurantId, cur);
    }
    return restaurants
      .map((r) => {
        const stats = agg.get(r.id) ?? { orders: 0, revenue: 0 };
        return {
          restaurant: r,
          orders: stats.orders,
          revenue: stats.revenue,
          rating: r.rating,
        };
      })
      .sort((a, b) => {
        if (topRestSort === 'revenue') return b.revenue - a.revenue;
        if (topRestSort === 'rating') return b.rating - a.rating;
        return b.orders - a.orders;
      })
      .slice(0, 5);
  }, [restaurants, filteredOrders, topRestSort]);

  const topPartners = useMemo(() => {
    const userMap = new Map(users.map((u) => [u.id, u]));
    const agg = new Map<string, { completed: number; active: number }>();
    for (const o of filteredOrders) {
      if (!o.deliveryPartnerId) continue;
      const cur = agg.get(o.deliveryPartnerId) ?? { completed: 0, active: 0 };
      if (o.status === 'delivered') cur.completed += 1;
      else if (o.status !== 'cancelled') cur.active += 1;
      agg.set(o.deliveryPartnerId, cur);
    }
    return deliveryPartners
      .map((p) => {
        const stats = agg.get(p.id) ?? { completed: 0, active: 0 };
        const pUser = userMap.get(p.userId);
        return {
          partner: p,
          name: pUser?.name ?? p.id,
          completed: stats.completed,
          active: stats.active,
          rating: p.rating,
        };
      })
      .sort((a, b) => {
        if (topPartnerSort === 'rating') return b.rating - a.rating;
        if (topPartnerSort === 'active') return b.active - a.active;
        return b.completed - a.completed;
      })
      .slice(0, 5);
  }, [deliveryPartners, users, filteredOrders, topPartnerSort]);

  const pendingApprovals = useMemo(() => {
    const userMap = new Map(users.map((u) => [u.id, u]));
    const restItems = restaurants
      .filter((r) => !r.isVerified)
      .map((r) => ({
        id: `rest-${r.id}`,
        name: r.name,
        type: 'Restaurant' as const,
        createdAt: r.createdAt,
        targetTab: 'restaurants',
      }));
    const partnerItems = deliveryPartners
      .filter((p) => !p.isVerified)
      .map((p) => ({
        id: `partner-${p.id}`,
        name: userMap.get(p.userId)?.name ?? p.id,
        type: 'Delivery Partner' as const,
        createdAt: p.createdAt,
        targetTab: 'partners',
      }));
    const combined = [...restItems, ...partnerItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      pendingRestaurants: restItems.length,
      pendingPartners: partnerItems.length,
      total: combined.length,
      recent: combined.slice(0, 4),
    };
  }, [restaurants, deliveryPartners, users]);

  const orderAlerts = useMemo(() => {
    const awaiting = orders.filter((o) => o.status === 'pending');
    const unassigned = orders.filter(
      (o) => !o.deliveryPartnerId && !['delivered', 'cancelled'].includes(o.status)
    );
    const seen = new Set<string>();
    const allAlerts = [...awaiting, ...unassigned].filter((o) => {
      if (seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
    const list =
      alertTab === 'awaiting' ? awaiting : alertTab === 'unassigned' ? unassigned : allAlerts;
    return {
      awaitingCount: awaiting.length,
      unassignedCount: unassigned.length,
      totalCount: allAlerts.length,
      items: list
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4),
    };
  }, [orders, alertTab]);

  const miniRevenueTrend = useMemo(() => {
    const completedTxns = transactions.filter(
      (t) =>
        t.status === 'completed' &&
        isWithinDateRange(t.createdAt, miniRevRange, referenceNow, '', '')
    );
    const total = completedTxns.reduce((s, t) => s + t.amount, 0);
    const buckets = new Map<string, { label: string; revenue: number }>();
    const sorted = [...completedTxns].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const t of sorted) {
      const label = formatDate(t.createdAt);
      const cur = buckets.get(label) ?? { label, revenue: 0 };
      cur.revenue += t.amount;
      buckets.set(label, cur);
    }
    return {
      total,
      series: Array.from(buckets.values()),
    };
  }, [transactions, miniRevRange, referenceNow]);

  const customerGrowth = useMemo(() => {
    const allCustomers = users.filter((u) => u.role === 'customer');
    const inRange = allCustomers.filter((u) =>
      isWithinDateRange(u.createdAt, custGrowthRange, referenceNow, '', '')
    );
    const prevBounds = getPreviousPeriodBounds(custGrowthRange, referenceNow, '', '');
    const prevCount = prevBounds
      ? allCustomers.filter((u) => {
          const t = new Date(u.createdAt).getTime();
          return !Number.isNaN(t) && t >= prevBounds.start && t <= prevBounds.end;
        }).length
      : null;

    const buckets = new Map<string, { label: string; customers: number }>();
    const sorted = [...inRange].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const u of sorted) {
      const label = formatDate(u.createdAt);
      const cur = buckets.get(label) ?? { label, customers: 0 };
      cur.customers += 1;
      buckets.set(label, cur);
    }
    return {
      total: inRange.length,
      comparison: getComparisonSubtitle(inRange.length, prevCount),
      series: Array.from(buckets.values()),
    };
  }, [users, custGrowthRange, referenceNow]);

  const comparedRestaurants = useMemo(() => {
    return comparedRestaurantIds
      .map((id) => restaurants.find((r) => r.id === id))
      .filter((r): r is Restaurant => Boolean(r))
      .map((r) => {
        const rOrders = filteredOrders.filter((o) => o.restaurantId === r.id);
        const completed = rOrders.filter((o) => o.status === 'delivered').length;
        const grossOrderValue = rOrders.reduce((s, o) => s + o.total, 0);
        return {
          restaurant: r,
          totalOrders: rOrders.length,
          completedOrders: completed,
          grossOrderValue,
          rating: r.rating,
        };
      });
  }, [comparedRestaurantIds, restaurants, filteredOrders]);

  const cuisinePerformance = useMemo(() => {
    const restMap = new Map(restaurants.map((r) => [r.id, r]));
    const agg = new Map<string, { label: string; orders: number; revenue: number }>();
    for (const o of filteredOrders) {
      const rest = restMap.get(o.restaurantId);
      if (!rest || rest.cuisine.length === 0) continue;
      for (const c of rest.cuisine) {
        const cur = agg.get(c) ?? { label: c, orders: 0, revenue: 0 };
        cur.orders += 1;
        cur.revenue += o.total;
        agg.set(c, cur);
      }
    }
    const sorted = Array.from(agg.values()).sort((a, b) =>
      cuisineSort === 'revenue' ? b.revenue - a.revenue : b.orders - a.orders
    );
    return sorted.slice(0, 5);
  }, [restaurants, filteredOrders, cuisineSort]);

  const peakHoursData = useMemo(() => {
    const dayFiltered = filteredOrders.filter((o) => {
      if (peakDayFilter === 'all') return true;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const day = d.getDay();
      const isWeekend = day === 0 || day === 6;
      return peakDayFilter === 'weekend' ? isWeekend : !isWeekend;
    });

    const hourBuckets = new Map<number, number>();
    for (const o of dayFiltered) {
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const h = d.getHours();
      hourBuckets.set(h, (hourBuckets.get(h) ?? 0) + 1);
    }

    const series = Array.from(hourBuckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([h, count]) => ({
        label: `${String(h).padStart(2, '0')}:00`,
        orders: count,
      }));

    let busiest: { label: string; orders: number; pct: number } | null = null;
    for (const item of series) {
      if (!busiest || item.orders > busiest.orders) {
        busiest = {
          label: item.label,
          orders: item.orders,
          pct: dayFiltered.length > 0 ? Math.round((item.orders / dayFiltered.length) * 100) : 0,
        };
      }
    }

    return {
      total: dayFiltered.length,
      busiest,
      series,
    };
  }, [filteredOrders, peakDayFilter]);

  const deliveryPerformance = useMemo(() => {
    const total = filteredOrders.length;
    const completedOrders = filteredOrders.filter((o) => o.status === 'delivered');
    const cancelled = filteredOrders.filter((o) => o.status === 'cancelled').length;
    const pending = total - completedOrders.length - cancelled;

    const durations: number[] = [];
    let onTimeCount = 0;
    let onTimeEligible = 0;

    for (const o of completedOrders) {
      if (o.actualDeliveryTime && o.createdAt) {
        const start = new Date(o.createdAt).getTime();
        const actual = new Date(o.actualDeliveryTime).getTime();
        if (!Number.isNaN(start) && !Number.isNaN(actual) && actual >= start) {
          durations.push(Math.round((actual - start) / 60000));
        }
        if (o.estimatedDeliveryTime) {
          const est = new Date(o.estimatedDeliveryTime).getTime();
          if (!Number.isNaN(est)) {
            onTimeEligible += 1;
            if (actual <= est) onTimeCount += 1;
          }
        }
      }
    }

    const avgDurationMins =
      durations.length > 0
        ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
        : null;
    const onTimePct =
      onTimeEligible > 0 ? Math.round((onTimeCount / onTimeEligible) * 100) : null;

    const chartData = [
      { name: 'Completed', value: completedOrders.length },
      { name: 'Pending / Active', value: pending },
      { name: 'Cancelled', value: cancelled },
    ].filter((d) => d.value > 0);

    return {
      total,
      completed: completedOrders.length,
      pending,
      cancelled,
      avgDurationMins,
      onTimePct,
      chartData,
    };
  }, [filteredOrders]);

  const customerRetention = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const o of filteredOrders) {
      if (!o.customerId) continue;
      const cur = counts.get(o.customerId) ?? { name: o.customerName || o.customerId, count: 0 };
      cur.count += 1;
      counts.set(o.customerId, cur);
    }

    const entries = Array.from(counts.entries());
    const repeatList = entries
      .filter(([, v]) => v.count >= 2)
      .sort((a, b) => b[1].count - a[1].count);
    const firstTimeCount = entries.filter(([, v]) => v.count === 1).length;
    const repeatOrderTotal = repeatList.reduce((s, [, v]) => s + v.count, 0);
    const repeatOrderPct =
      filteredOrders.length > 0 ? Math.round((repeatOrderTotal / filteredOrders.length) * 100) : 0;

    const chartData = [
      { name: 'Repeat Customers', value: repeatList.length },
      { name: 'First-Time Customers', value: firstTimeCount },
    ].filter((d) => d.value > 0);

    return {
      totalCustomers: entries.length,
      repeatCount: repeatList.length,
      firstTimeCount,
      repeatOrderPct,
      topRepeat: repeatList.slice(0, 4).map(([id, v]) => ({ id, ...v })),
      chartData,
    };
  }, [filteredOrders]);

  const refundAnalytics = useMemo(() => {
    const filtered = isInvalidCustomRange
      ? []
      : refunds.filter((r) =>
          isWithinDateRange(r.createdAt, dateRange, referenceNow, customStart, customEnd)
        );
    const pending = filtered.filter((r) => r.status === 'pending').length;
    const approved = filtered.filter((r) => r.status === 'approved').length;
    const completed = filtered.filter((r) => r.status === 'processed').length;
    const rejected = filtered.filter((r) => r.status === 'rejected').length;
    const refundedAmount = filtered
      .filter((r) => r.status === 'processed')
      .reduce((s, r) => s + r.amount, 0);

    const chartData = [
      { name: 'Pending', value: pending },
      { name: 'Approved', value: approved },
      { name: 'Completed', value: completed },
      { name: 'Rejected', value: rejected },
    ].filter((d) => d.value > 0);

    const recent = [...filtered]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4);

    return {
      total: filtered.length,
      pending,
      approved,
      completed,
      rejected,
      refundedAmount,
      chartData,
      recent,
    };
  }, [refunds, dateRange, referenceNow, customStart, customEnd, isInvalidCustomRange]);

  const recentOrders = useMemo(
    () =>
      [...filteredOrders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4),
    [filteredOrders]
  );

  const recentRegistrations = useMemo(
    () =>
      [...filteredUsers]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4),
    [filteredUsers]
  );

  const recentRestaurantActivity = useMemo(
    () => restaurants.slice(0, 4),
    [restaurants]
  );

  const recentEvents = useMemo(
    () =>
      [...auditLogs]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 4),
    [auditLogs]
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    setHasError(false);
    setTimeout(() => setIsRefreshing(false), 300);
  };

  if (hasError) {
    return (
      <ErrorState
        title="Unable to load overview metrics"
        description="Simulated dashboard metrics encountered an error. Please retry."
        onRetry={handleRefresh}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header & Date Range Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
              Welcome back, {adminName ?? 'Super Admin'}
            </h2>
            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#F97316]">
              Simulated Demo Data
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Platform-wide operational overview for {DATE_RANGE_LABELS[dateRange].toLowerCase()}.
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Date range filter"
              className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              {(['today', '7d', '30d', 'this_month', 'custom'] as DateRangeOption[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setDateRange(range)}
                  aria-pressed={dateRange === range}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    dateRange === range
                      ? 'bg-[#F97316] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {range === 'custom' && <Calendar className="h-3.5 w-3.5" />}
                  {DATE_RANGE_LABELS[range]}
                </button>
              ))}
            </div>

            {(dateRange !== '30d' || customStart || customEnd) && (
              <button
                type="button"
                onClick={() => {
                  setDateRange('30d');
                  setCustomStart('');
                  setCustomEnd('');
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh overview metrics"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {dateRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500">From:</span>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label="Custom start date"
                  className="rounded-lg border border-slate-200 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500">To:</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label="Custom end date"
                  className="rounded-lg border border-slate-200 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              {isInvalidCustomRange && (
                <span className="font-semibold text-red-600">
                  Start date cannot be after end date.
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {isRefreshing ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <>
          {/* 6 Clickable Platform KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Total Orders"
            >
              <KPICard
                title="Total Orders"
                value={filteredOrders.length}
                subtitle={getComparisonSubtitle(filteredOrders.length, prevMetrics.orders)}
                icon={<ShoppingBag className="h-5 w-5" />}
                accent="gold"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('customers')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Total Customers"
            >
              <KPICard
                title="Total Customers"
                value={customers.length}
                subtitle={getComparisonSubtitle(customers.length, prevMetrics.customers)}
                icon={<Users className="h-5 w-5" />}
                accent="navy"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('restaurants')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Active Restaurants"
            >
              <KPICard
                title="Active Restaurants"
                value={activeRestaurants.length}
                subtitle={`of ${restaurants.length} total`}
                icon={<Store className="h-5 w-5" />}
                accent="orange"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('partners')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Registered Delivery Partners"
            >
              <KPICard
                title="Delivery Partners"
                value={deliveryPartners.length}
                subtitle="Registered fleet"
                icon={<Bike className="h-5 w-5" />}
                accent="green"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Total Revenue"
            >
              <KPICard
                title="Total Revenue"
                value={formatCurrency(totalRevenue)}
                subtitle={getComparisonSubtitle(totalRevenue, prevMetrics.revenue, formatCurrency)}
                icon={<IndianRupee className="h-5 w-5" />}
                accent="green"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#F97316] rounded-2xl"
              aria-label="View Successful Deliveries"
            >
              <KPICard
                title="Successful Deliveries"
                value={successfulDeliveries}
                subtitle={getComparisonSubtitle(successfulDeliveries, prevMetrics.deliveries)}
                icon={<CheckCircle2 className="h-5 w-5" />}
                accent="navy"
              />
            </button>
          </div>

          {/* Dashboard Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-base font-bold">Orders Trend</h3>
                <select
                  value={statusChartFilter}
                  onChange={(e) => setStatusChartFilter(e.target.value as typeof statusChartFilter)}
                  aria-label="Filter orders trend by status"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">All Orders</option>
                  <option value="active">Active Only</option>
                  <option value="completed">Delivered Only</option>
                </select>
              </div>
              {ordersTrendData.length > 0 ? (
                <OrdersBarChart data={ordersTrendData} dataKey="orders" />
              ) : (
                <EmptyState
                  title="No order trend data"
                  description="No orders match the selected date range and status filter."
                />
              )}
            </div>

            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold">Revenue Trend (INR)</h3>
                  <p className="text-xs text-slate-500">
                    Completed txns: <span className="font-bold text-slate-800 dark:text-slate-200">{formatCurrency(miniRevenueTrend.total)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={miniRevRange}
                    onChange={(e) => setMiniRevRange(e.target.value as typeof miniRevRange)}
                    aria-label="Revenue trend time range"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="this_month">This Month</option>
                  </select>
                  <Link
                    href="/finance"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                  >
                    View Finance <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              {miniRevenueTrend.series.length > 0 ? (
                <RevenueAreaChart data={miniRevenueTrend.series} dataKey="revenue" />
              ) : (
                <EmptyState
                  title="No revenue trend data"
                  description="No completed transactions match the selected time range."
                />
              )}
            </div>

            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Order Status Distribution</h3>
                <span className="text-xs font-semibold text-slate-500">
                  Total: {filteredOrders.length} orders
                </span>
              </div>
              {orderStatusData.length > 0 ? (
                <>
                  <CategoryPieChart data={orderStatusData} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {orderStatusData.map((entry) => {
                      const pct =
                        filteredOrders.length > 0
                          ? Math.round((entry.value / filteredOrders.length) * 100)
                          : 0;
                      return (
                        <button
                          key={entry.name}
                          type="button"
                          onClick={() => onNavigateTab('orders')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span>{entry.name}:</span>
                          <span className="font-bold">{entry.value}</span>
                          <span className="text-slate-400">({pct}%)</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <EmptyState
                  title="No order status data"
                  description="No orders found in the selected period."
                />
              )}
            </div>

            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 font-heading text-base font-bold">Restaurant Performance (Orders)</h3>
              {restaurantPerformanceData.length > 0 ? (
                <OrdersBarChart data={restaurantPerformanceData} dataKey="orders" />
              ) : (
                <EmptyState
                  title="No restaurant performance data"
                  description="No restaurant orders found in the selected period."
                />
              )}
            </div>
          </div>

          {/* Refund Analytics Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Refund Analytics</h3>
                <p className="text-xs text-slate-500">
                  {refundAnalytics.total} requests • {formatCurrency(refundAnalytics.refundedAmount)} completed refunds ({DATE_RANGE_LABELS[dateRange].toLowerCase()})
                </p>
              </div>
              <Link
                href="/finance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
              >
                View All <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {refundAnalytics.total === 0 ? (
              <EmptyState
                title="No refund requests"
                description="No refund records match the selected date range."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <CategoryPieChart data={refundAnalytics.chartData} />
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500">Pending</p>
                      <p className="font-bold text-amber-600">{refundAnalytics.pending}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500">Approved</p>
                      <p className="font-bold text-sky-600">{refundAnalytics.approved}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500">Completed</p>
                      <p className="font-bold text-emerald-600">{refundAnalytics.completed}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <p className="text-[11px] text-slate-500">Rejected</p>
                      <p className="font-bold text-rose-600">{refundAnalytics.rejected}</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {refundAnalytics.recent.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
                      >
                        <div>
                          <span className="font-semibold">{r.orderNumber}</span>
                          <span className="ml-2 text-slate-500">{formatDate(r.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{formatCurrency(r.amount)}</span>
                          <StatusBadge status={r.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer Retention Analytics Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Customer Repeat Behavior</h3>
                <p className="text-xs text-slate-500">
                  {customerRetention.totalCustomers} ordering customers • {customerRetention.repeatOrderPct}% repeat-order share ({DATE_RANGE_LABELS[dateRange].toLowerCase()}; 2+ orders in period)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('customers')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
              >
                View All <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {customerRetention.totalCustomers === 0 ? (
              <EmptyState
                title="No customer order data"
                description="No customer orders match the selected date range."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <CategoryPieChart data={customerRetention.chartData} />
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                      <p className="text-slate-500">Repeat Customers</p>
                      <p className="mt-1 text-lg font-bold text-emerald-600">{customerRetention.repeatCount}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                      <p className="text-slate-500">First-Time Customers</p>
                      <p className="mt-1 text-lg font-bold text-sky-600">{customerRetention.firstTimeCount}</p>
                    </div>
                  </div>
                  {customerRetention.topRepeat.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-slate-500">Customers with Repeat Orders</p>
                      {customerRetention.topRepeat.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
                        >
                          <span className="font-semibold">{c.name}</span>
                          <span className="font-bold text-[#F97316]">{c.count} orders</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Delivery Performance Analytics Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Delivery Performance Analytics</h3>
                <p className="text-xs text-slate-500">
                  {deliveryPerformance.total} total deliveries for {DATE_RANGE_LABELS[dateRange].toLowerCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('partners')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
              >
                View All <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {deliveryPerformance.total === 0 ? (
              <EmptyState
                title="No delivery data"
                description="No delivery records match the selected date range."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <CategoryPieChart data={deliveryPerformance.chartData} />
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Completed</p>
                    <p className="mt-1 text-lg font-bold text-emerald-600">{deliveryPerformance.completed}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Pending / Active</p>
                    <p className="mt-1 text-lg font-bold text-amber-600">{deliveryPerformance.pending}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <p className="text-slate-500">Cancelled</p>
                    <p className="mt-1 text-lg font-bold text-rose-600">{deliveryPerformance.cancelled}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <p className="text-slate-500">On-Time / Avg Time</p>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {deliveryPerformance.onTimePct !== null ? `${deliveryPerformance.onTimePct}%` : 'Unavailable'}
                      {' • '}
                      {deliveryPerformance.avgDurationMins !== null
                        ? `${deliveryPerformance.avgDurationMins}m`
                        : 'Unavailable'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Peak Ordering Hours Analytics Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Peak Ordering Hours</h3>
                <p className="text-xs text-slate-500">
                  {peakHoursData.busiest
                    ? `Busiest hour: ${peakHoursData.busiest.label} (${peakHoursData.busiest.orders} orders • ${peakHoursData.busiest.pct}%)`
                    : `No ordering hour data for ${DATE_RANGE_LABELS[dateRange].toLowerCase()}`}
                </p>
              </div>
              <select
                value={peakDayFilter}
                onChange={(e) => setPeakDayFilter(e.target.value as typeof peakDayFilter)}
                aria-label="Filter peak hours by day type"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Days</option>
                <option value="weekday">Weekdays</option>
                <option value="weekend">Weekends</option>
              </select>
            </div>

            {peakHoursData.series.length === 0 ? (
              <EmptyState
                title="No peak ordering data"
                description="No orders match the selected date range and day filter."
              />
            ) : (
              <OrdersBarChart data={peakHoursData.series} dataKey="orders" />
            )}
          </div>

          {/* Cuisine Performance Analytics Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Cuisine Performance Analytics</h3>
                <p className="text-xs text-slate-500">
                  Top 5 cuisines for {DATE_RANGE_LABELS[dateRange].toLowerCase()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={cuisineSort}
                  onChange={(e) => setCuisineSort(e.target.value as typeof cuisineSort)}
                  aria-label="Sort cuisine performance"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="orders">Most Orders</option>
                  <option value="revenue">Highest Revenue</option>
                </select>
                <button
                  type="button"
                  onClick={() => onNavigateTab('analytics')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {cuisinePerformance.length === 0 ? (
              <EmptyState
                title="No cuisine performance data"
                description="No orders with cuisine metadata match the selected date range."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                <OrdersBarChart
                  data={cuisinePerformance}
                  dataKey={cuisineSort === 'revenue' ? 'revenue' : 'orders'}
                />
                <div className="space-y-2.5">
                  {cuisinePerformance.map((c, idx) => {
                    const pct =
                      filteredOrders.length > 0
                        ? Math.round((c.orders / filteredOrders.length) * 100)
                        : 0;
                    return (
                      <div
                        key={c.label}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[11px] font-bold text-[#F97316]">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{c.label}</p>
                            <p className="text-[11px] text-slate-500">
                              {c.orders} orders ({pct}%) • {formatCurrency(c.revenue)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Restaurant Performance Comparison Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Restaurant Performance Comparison</h3>
                <p className="text-xs text-slate-500">
                  Compare up to 3 restaurants for {DATE_RANGE_LABELS[dateRange].toLowerCase()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {comparedRestaurantIds.length < 3 && (
                  <select
                    value=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id && !comparedRestaurantIds.includes(id) && comparedRestaurantIds.length < 3) {
                        setComparedRestaurantIds((prev) => [...prev, id]);
                      }
                    }}
                    aria-label="Add restaurant to compare"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="">+ Add restaurant...</option>
                    {restaurants
                      .filter((r) => !comparedRestaurantIds.includes(r.id))
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateTab('restaurants')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View Restaurants <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {comparedRestaurants.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {comparedRestaurants.map(({ restaurant: r }) => (
                  <span
                    key={r.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {r.name}
                    <button
                      type="button"
                      onClick={() =>
                        setComparedRestaurantIds((prev) => prev.filter((id) => id !== r.id))
                      }
                      aria-label={`Remove ${r.name} from comparison`}
                      className="text-slate-400 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {comparedRestaurants.length === 0 ? (
              <EmptyState
                title="No restaurants selected"
                description="Select up to 3 restaurants above to compare their performance."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">Restaurant</th>
                      <th className="py-2 px-3">Total Orders</th>
                      <th className="py-2 px-3">Completed</th>
                      <th className="py-2 px-3">Gross Order Value</th>
                      <th className="py-2 pl-3">Avg Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {comparedRestaurants.map((row) => (
                      <tr key={row.restaurant.id}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                          {row.restaurant.name}
                        </td>
                        <td className="py-2.5 px-3">{row.totalOrders}</td>
                        <td className="py-2.5 px-3">{row.completedOrders}</td>
                        <td className="py-2.5 px-3 font-semibold">{formatCurrency(row.grossOrderValue)}</td>
                        <td className="py-2.5 pl-3">★ {row.rating ? row.rating.toFixed(1) : 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Customer Growth Chart */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Customer Growth</h3>
                <p className="text-xs text-slate-500">
                  {customerGrowth.total} new customers • {customerGrowth.comparison}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={custGrowthRange}
                  onChange={(e) => setCustGrowthRange(e.target.value as typeof custGrowthRange)}
                  aria-label="Customer growth date range"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="this_month">This Month</option>
                </select>
                <button
                  type="button"
                  onClick={() => onNavigateTab('customers')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {customerGrowth.series.length > 0 ? (
              <MultiLineChart
                data={customerGrowth.series}
                lines={[{ key: 'customers', name: 'New Customers', color: '#F97316' }]}
              />
            ) : (
              <EmptyState
                title="No customer growth data"
                description="No customer registrations match the selected date range."
              />
            )}
          </div>

          {/* Top Restaurants & Top Delivery Partners Widgets */}
          <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Top Restaurants</h3>
                <p className="text-xs text-slate-500">Ranked by {topRestSort} for selected period</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={topRestSort}
                  onChange={(e) => setTopRestSort(e.target.value as typeof topRestSort)}
                  aria-label="Sort top restaurants"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="orders">Most Orders</option>
                  <option value="revenue">Highest Revenue</option>
                  <option value="rating">Highest Rating</option>
                </select>
                <button
                  type="button"
                  onClick={() => onNavigateTab('restaurants')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {topRestaurants.length === 0 ? (
              <EmptyState title="No restaurant data" description="No restaurants available to rank." />
            ) : (
              <div className="space-y-2.5">
                {topRestaurants.map(({ restaurant: r, orders: ordCount, revenue, rating }, idx) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[11px] font-bold text-[#F97316]">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{r.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {ordCount} orders • {formatCurrency(revenue)} • ★ {rating.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={r.isVerified ? (r.isOpen ? 'active' : 'inactive') : 'pending'}
                      label={r.isVerified ? (r.isOpen ? 'Open' : 'Closed') : 'Pending'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Delivery Partners Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Top Delivery Partners</h3>
                <p className="text-xs text-slate-500">Ranked by {topPartnerSort} for selected period</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={topPartnerSort}
                  onChange={(e) => setTopPartnerSort(e.target.value as typeof topPartnerSort)}
                  aria-label="Sort top delivery partners"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="completed">Most Completed</option>
                  <option value="rating">Highest Rating</option>
                  <option value="active">Most Active</option>
                </select>
                <button
                  type="button"
                  onClick={() => onNavigateTab('partners')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {topPartners.length === 0 ? (
              <EmptyState title="No delivery partner data" description="No delivery partners available to rank." />
            ) : (
              <div className="space-y-2.5">
                {topPartners.map(({ partner: p, name, completed, active, rating }, idx) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[11px] font-bold text-[#F97316]">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{name}</p>
                        <p className="text-[11px] text-slate-500">
                          {completed} completed • {active} active • ★ {rating ? rating.toFixed(1) : 'N/A'}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={p.isVerified ? (p.isOnline ? 'active' : 'inactive') : 'pending'}
                      label={p.isVerified ? (p.isOnline ? 'Online' : 'Offline') : 'Pending KYC'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>

          {/* Pending Approvals Summary Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Pending Approvals Summary</h3>
                <p className="text-xs text-slate-500">
                  {pendingApprovals.total} total pending ({pendingApprovals.pendingRestaurants} restaurants •{' '}
                  {pendingApprovals.pendingPartners} riders)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigateTab('restaurants')}
                  className="inline-flex items-center gap-1 text-[#F97316] hover:underline"
                >
                  Review Restaurants <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('partners')}
                  className="inline-flex items-center gap-1 text-[#F97316] hover:underline"
                >
                  Review Riders <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {pendingApprovals.recent.length === 0 ? (
              <EmptyState
                title="No pending applications"
                description="All restaurant and delivery partner applications have been reviewed."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {pendingApprovals.recent.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-left text-xs transition hover:border-orange-200 hover:bg-orange-50/30 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.type} • Applied {formatDate(item.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status="pending" label="Pending" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pending Orders Alert Widget */}
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold">Pending Orders Alert</h3>
                <p className="text-xs text-slate-500">
                  {orderAlerts.awaitingCount} awaiting acceptance • {orderAlerts.unassignedCount} unassigned to rider
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                  {(
                    [
                      ['all', `All (${orderAlerts.totalCount})`],
                      ['awaiting', `Awaiting (${orderAlerts.awaitingCount})`],
                      ['unassigned', `Unassigned (${orderAlerts.unassignedCount})`],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAlertTab(id)}
                      className={`rounded-md px-2 py-1 font-semibold ${
                        alertTab === id ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('orders')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {orderAlerts.items.length === 0 ? (
              <EmptyState
                title="No orders requiring attention"
                description="All active orders have been accepted and assigned."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {orderAlerts.items.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onNavigateTab('orders')}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-left text-xs transition hover:border-orange-200 hover:bg-orange-50/30 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {o.orderNumber} • {o.restaurantName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {o.customerName} • {formatDateTime(o.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Recent Orders</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('orders')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  View all <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {recentOrders.length > 0 ? (
                <div className="space-y-3">
                  {recentOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {o.orderNumber} • {o.restaurantName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {o.customerName} • {formatDateTime(o.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs font-bold">{formatCurrency(o.total)}</span>
                        <StatusBadge status={o.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No recent orders" description="No orders in this date range." />
              )}
            </div>

            {/* Recent Registrations */}
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Recent Registrations</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('users')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  Manage users <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {recentRegistrations.length > 0 ? (
                <div className="space-y-3">
                  {recentRegistrations.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#F97316] dark:bg-slate-800">
                          <UserPlus className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {u.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {u.role} • {formatDate(u.createdAt)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        status={u.isActive ? 'active' : 'suspended'}
                        label={u.isActive ? 'Active' : 'Suspended'}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No recent registrations" description="No new users in this date range." />
              )}
            </div>

            {/* Recent Restaurant Activity */}
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Restaurant Activity</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('restaurants')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  Review KYC <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-3">
                {recentRestaurantActivity.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {r.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {r.address.city} • Commission {r.commissionRate}%
                      </p>
                    </div>
                    <StatusBadge
                      status={r.isVerified ? 'approved' : 'pending'}
                      label={r.isVerified ? 'Verified' : 'Pending KYC'}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Important Platform Events */}
            <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold">Important Platform Events</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('audit')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                >
                  Audit logs <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {recentEvents.length > 0 ? (
                <div className="space-y-3">
                  {recentEvents.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                    >
                      <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {log.action}
                        </p>
                        <p className="text-xs text-slate-500">
                          {log.actorName} • {formatDateTime(log.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No platform events" description="No recent audit events recorded." />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
