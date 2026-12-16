'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Brain,
  Clock,
  Download,
  Flame,
  Info,
  MessageSquareHeart,
  Sparkles,
  TrendingUp,
  UserMinus,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard } from '@/components/ui/States';
import { CategoryPieChart, MultiLineChart, OrdersBarChart, RevenueAreaChart } from '@/components/charts/Charts';
import { usePlatformStore } from '@/stores/platformStore';
import { exportToCSV, formatCurrency } from '@/utils';

const PEAK_HOURS_DATA = [
  { label: '09h', orders: 42 },
  { label: '12h', orders: 165 },
  { label: '14h', orders: 128 },
  { label: '17h', orders: 74 },
  { label: '20h', orders: 215 },
  { label: '22h', orders: 148 },
];

const DEMAND_FORECAST_DATA = [
  { label: 'Dec 17', actual: 420, forecast: 445 },
  { label: 'Dec 18', actual: 460, forecast: 478 },
  { label: 'Dec 19', actual: 510, forecast: 535 },
  { label: 'Dec 20', actual: null, forecast: 640 },
  { label: 'Dec 21', actual: null, forecast: 695 },
  { label: 'Dec 22', actual: null, forecast: 610 },
];

const REVENUE_FORECAST_DATA = [
  { label: 'Week 1', revenue: 310000, predicted: 305000 },
  { label: 'Week 2', revenue: 365000, predicted: 358000 },
  { label: 'Week 3', revenue: 412000, predicted: 425000 },
  { label: 'Week 4 (Est)', revenue: 0, predicted: 472000 },
];

export function AnalyticsDashboardView() {
  const { orders, restaurants, foodItems, reviews, transactions } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [persona, setPersona] = useState<'spice_lover' | 'healthy_vegan' | 'weekend_family'>('spice_lover');

  const totalRevenue = transactions.filter((t) => t.status === 'completed').reduce((s, t) => s + t.amount, 0);
  const avgOrderValue = orders.length > 0 ? Math.round(orders.reduce((s, o) => s + o.total, 0) / orders.length) : 0;

  const cuisinePie = useMemo(() => {
    const counts: Record<string, number> = {};
    restaurants.forEach((r) => {
      r.cuisine.forEach((c) => {
        counts[c] = (counts[c] ?? 0) + r.reviewCount;
      });
    });
    return Object.entries(counts)
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }));
  }, [restaurants]);

  const popularDishes = useMemo(
    () => [...foodItems].sort((a, b) => b.orderCount - a.orderCount).slice(0, 6),
    [foodItems]
  );

  const recommendedDishes = useMemo(() => {
    if (persona === 'healthy_vegan') return foodItems.filter((f) => f.isVeg && (f.calories ?? 500) < 500).slice(0, 3);
    if (persona === 'weekend_family') return foodItems.filter((f) => f.price >= 340).slice(0, 3);
    return foodItems.filter((f) => f.tags.some((t) => ['Spicy', 'Bestseller', 'Trending'].includes(t))).slice(0, 3);
  }, [foodItems, persona]);

  const sentimentStats = useMemo(() => {
    const pos = reviews.filter((r) => r.rating >= 4).length;
    const neu = reviews.filter((r) => r.rating === 3).length;
    const neg = reviews.filter((r) => r.rating < 3).length;
    return [
      { name: 'Positive (4-5★)', value: Math.max(pos, 1) * 28 },
      { name: 'Neutral (3★)', value: Math.max(neu, 1) * 6 },
      { name: 'Needs Attention (<3★)', value: Math.max(neg, 1) * 2 },
    ];
  }, [reviews]);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Analytics Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'forecasting', label: 'Demand & Revenue AI', icon: <Brain className="h-4 w-4" /> },
    { id: 'food', label: 'Food & Cuisine Insights', icon: <Utensils className="h-4 w-4" /> },
    { id: 'recommendations', label: 'AI Recommendations', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'churn', label: 'Churn & Sentiment', icon: <MessageSquareHeart className="h-4 w-4" /> },
  ];

  return (
    <DashboardLayout
      requiredRole="analytics"
      title="Analytics & Simulated AI Lab"
      subtitle="Unified business intelligence, peak-hour heatmaps, and demonstration demand forecasting."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerActions={
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            aria-label="Date range"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <button
            type="button"
            onClick={() => {
              exportToCSV(
                `bitebridge-analytics-${dateRange}.csv`,
                popularDishes.map((d) => ({
                  dish: d.name,
                  priceINR: d.price,
                  orders: d.orderCount,
                  rating: d.rating,
                }))
              );
              toast.success('Exported Analytics Report CSV!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export Report
          </button>
        </div>
      }
    >
      {/* Clear Demo AI Notice */}
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/90 px-5 py-3.5 text-xs text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
        <Info className="h-4 w-4 shrink-0 text-sky-600" />
        <span>
          <strong>Demonstration AI Data Notice:</strong> All demand forecasts, churn probabilities, sentiment breakdowns, and dish recommendations shown below use simulated datasets for frontend demonstration only (no live ML model training).
        </span>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Live Order Count" value={orders.length} subtitle={`Across ${restaurants.length} kitchens`} icon={<Activity className="h-5 w-5" />} accent="orange" />
        <KPICard title="Avg Order Value" value={formatCurrency(avgOrderValue)} trend={{ value: '+6.4% vs prev', positive: true }} icon={<TrendingUp className="h-5 w-5" />} accent="green" />
        <KPICard title="Processed Revenue" value={formatCurrency(totalRevenue)} subtitle={`Window: ${dateRange}`} icon={<Flame className="h-5 w-5" />} accent="gold" />
        <KPICard title="Predicted Churn Risk" value="4.2%" subtitle="Simulated cohort metric" icon={<UserMinus className="h-5 w-5" />} accent="navy" />
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 font-heading text-base font-bold">
              <Clock className="h-4 w-4 text-[#F97316]" /> Peak Ordering Hours
            </h2>
            <OrdersBarChart data={PEAK_HOURS_DATA} color="#F97316" />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Restaurant Performance Comparison</h2>
            <OrdersBarChart
              data={restaurants.map((r) => ({ label: r.name.split(' ')[0], orders: r.reviewCount }))}
              color="#16A34A"
            />
          </div>
        </div>
      )}

      {activeTab === 'forecasting' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-1 font-heading text-base font-bold">Food Demand Forecast (Demo Data)</h2>
            <p className="mb-3 text-xs text-slate-500">Projected order volume surge for upcoming weekend dinner slots</p>
            <MultiLineChart
              data={DEMAND_FORECAST_DATA}
              lines={[
                { dataKey: 'actual', name: 'Observed Orders', color: '#0EA5E9' },
                { dataKey: 'forecast', name: 'Simulated Forecast', color: '#F97316' },
              ]}
            />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-1 font-heading text-base font-bold">Revenue Forecasting (INR, Demo)</h2>
            <p className="mb-3 text-xs text-slate-500">Projected weekly GMV trajectory</p>
            <RevenueAreaChart data={REVENUE_FORECAST_DATA} dataKey="predicted" color="#16A34A" />
          </div>
        </div>
      )}

      {activeTab === 'food' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Cuisine Popularity Share</h2>
            <CategoryPieChart data={cuisinePie} />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Top Performing Dishes</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {popularDishes.map((d, i) => (
                <div key={d.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-xs font-bold text-[#F97316]">
                      #{i + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{d.name}</p>
                      <p className="text-xs text-slate-500">{d.orderCount} orders • ★ {d.rating}</p>
                    </div>
                  </div>
                  <span className="font-heading font-bold">{formatCurrency(d.price * d.orderCount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="font-heading text-base font-bold">Simulated AI Dish Recommender</h2>
              <p className="text-xs text-slate-500">Select a diner persona to preview rule-based simulated recommendations.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'spice_lover', label: 'Spice & Biryani Lover' },
                { id: 'healthy_vegan', label: 'Low-Calorie Veg' },
                { id: 'weekend_family', label: 'Weekend Feast' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersona(p.id as typeof persona)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                    persona === p.id ? 'bg-[#F97316] text-white' : 'bg-orange-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {recommendedDishes.map((d) => (
              <div key={d.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#16A34A]">
                  94% Match Score (Demo)
                </span>
                <h3 className="mt-3 font-heading text-base font-bold">{d.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{d.description}</p>
                <p className="mt-3 font-heading text-base font-bold text-[#F97316]">{formatCurrency(d.price)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'churn' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Review Sentiment Analysis (Demo)</h2>
            <CategoryPieChart data={sentimentStats} />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Customer Churn Cohort Signals (Demo)</h2>
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-emerald-50/70 p-4 dark:bg-slate-800">
                <p className="font-bold text-[#16A34A]">Healthy Repeat Cohort (78%)</p>
                <p className="text-xs text-slate-500">Orders ≥ 3x/month • Avg rating 4.8★</p>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-4 dark:bg-slate-800">
                <p className="font-bold text-amber-700">Cooling Cohort (17.8%)</p>
                <p className="text-xs text-slate-500">No orders in 21 days • Recommended: FEAST20 win-back coupon</p>
              </div>
              <div className="rounded-xl bg-rose-50/70 p-4 dark:bg-slate-800">
                <p className="font-bold text-rose-600">At-Risk Churn (4.2%)</p>
                <p className="text-xs text-slate-500">Experienced delayed delivery or cancellation • Recommended: Priority care follow-up</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
