'use client';

import { useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Gift,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  Plus,
  Settings,
  Sparkles,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrdersBarChart, RevenueAreaChart } from '@/components/charts/Charts';
import { AiMarketingCopyGenerator } from '@/features/marketing/AiMarketingCopyGenerator';
import { usePlatformStore } from '@/stores/platformStore';
import type { CampaignType } from '@/types';
import { formatCurrency } from '@/utils';

const CAMPAIGN_PERF = [
  { label: 'Winter Spice', revenue: 348000, orders: 642 },
  { label: 'First Bite', revenue: 162000, orders: 418 },
  { label: 'Midnight', revenue: 69000, orders: 175 },
];

export function MarketingDashboardView() {
  const {
    campaigns,
    coupons,
    banners,
    referrals,
    loyaltyRewards,
    restaurants,
    addCampaign,
    updateCampaignStatus,
    addCoupon,
    toggleCouponActive,
    addBanner,
    toggleBannerActive,
    updateRestaurantProfile,
    broadcastPromoNotification,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [campaignStatusFilter, setCampaignStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [campaignFromDate, setCampaignFromDate] = useState('');
  const [campaignToDate, setCampaignToDate] = useState('');
  const [newCamp, setNewCamp] = useState({ name: '', description: '', type: 'festival' as CampaignType, budget: 100000 });
  const [newCoupon, setNewCoupon] = useState({ code: '', name: '', value: 100, minimumOrder: 399 });
  const [newBanner, setNewBanner] = useState({ title: '', subtitle: '', badge: 'FESTIVAL' });
  const [promoTitle, setPromoTitle] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  const activeCampaigns = campaigns.filter((c) => c.status === 'active');
  const filteredCampaigns = campaigns.filter((c) => {
    if (campaignStatusFilter !== 'all' && c.status !== campaignStatusFilter) return false;
    if (campaignFromDate && c.endDate.slice(0, 10) < campaignFromDate) return false;
    if (campaignToDate && c.startDate.slice(0, 10) > campaignToDate) return false;
    return true;
  });
  const totalAttrRevenue = campaigns.reduce((s, c) => s + c.metrics.revenue, 0);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Marketing Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'campaigns', label: 'Campaigns', icon: <Megaphone className="h-4 w-4" />, badge: activeCampaigns.length },
    { id: 'coupons', label: 'Coupons & Discounts', icon: <Tag className="h-4 w-4" /> },
    { id: 'banners', label: 'Banners & Featured', icon: <ImageIcon className="h-4 w-4" /> },
    { id: 'loyalty', label: 'Referrals & Loyalty', icon: <Gift className="h-4 w-4" /> },
    { id: 'segments', label: 'Segments & Push', icon: <Users className="h-4 w-4" /> },
    { id: 'analytics', label: 'Campaign ROI', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'Marketing Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <DashboardLayout
      requiredRole="marketing"
      title="Growth & Marketing Studio"
      subtitle="Launch festival campaigns, coupons, customer segments, promotional banners, and referral rewards."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Attributed Revenue" value={formatCurrency(totalAttrRevenue)} trend={{ value: '4.2x Avg ROI', positive: true }} icon={<Sparkles className="h-5 w-5" />} accent="orange" />
        <KPICard title="Active Campaigns" value={activeCampaigns.length} subtitle={`Of ${campaigns.length} total`} icon={<Megaphone className="h-5 w-5" />} accent="green" />
        <KPICard title="Active Coupons" value={coupons.filter((c) => c.isActive).length} subtitle={`${coupons.reduce((s, c) => s + c.usedCount, 0)} redemptions`} icon={<Tag className="h-5 w-5" />} accent="gold" />
        <KPICard title="Referral Signups" value={referrals[0]?.totalReferrals ?? 0} subtitle={`${referrals[0]?.conversions ?? 0} converted`} icon={<Award className="h-5 w-5" />} accent="navy" />
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Campaign Revenue Attribution (INR)</h2>
            <RevenueAreaChart data={CAMPAIGN_PERF} />
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-heading text-base font-bold">Conversions by Campaign</h2>
            <OrdersBarChart data={CAMPAIGN_PERF} />
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="space-y-5">
          <AiMarketingCopyGenerator
            campaignType={newCamp.type}
            onApplyToCampaign={(name, description) => {
              setNewCamp((prev) => ({ ...prev, name, description }));
              toast.success('Applied AI copy to campaign form!');
            }}
            onApplyToCoupon={(code, name) => {
              setNewCoupon((prev) => ({ ...prev, code, name }));
              setActiveTab('coupons');
              toast.success('Applied AI coupon draft!');
            }}
          />
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Campaign Name"
              value={newCamp.name}
              onChange={(e) => setNewCamp({ ...newCamp, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Description"
              value={newCamp.description}
              onChange={(e) => setNewCamp({ ...newCamp, description: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={newCamp.type}
              onChange={(e) => setNewCamp({ ...newCamp, type: e.target.value as CampaignType })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="festival">Festival</option>
              <option value="discount">Discount</option>
              <option value="free_delivery">Free Delivery</option>
              <option value="new_user">New User</option>
            </select>
            <input
              type="number"
              placeholder="Budget ₹"
              value={newCamp.budget}
              onChange={(e) => setNewCamp({ ...newCamp, budget: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newCamp.name.trim()) {
                  toast.error('Please enter a campaign name.');
                  return;
                }
                if (newCamp.budget <= 0) {
                  toast.error('Campaign budget must be greater than ₹0.');
                  return;
                }
                addCampaign({
                  name: newCamp.name.trim(),
                  description: newCamp.description || 'Promotional food festival campaign.',
                  type: newCamp.type,
                  status: 'active',
                  startDate: '2026-12-16',
                  endDate: '2027-01-15',
                  budget: newCamp.budget,
                  targetAudience: { id: 'seg-all', name: 'All Active Diners', criteria: {}, userCount: 24000 },
                  channels: ['Push', 'In-App Banner'],
                });
                setNewCamp({ name: '', description: '', type: 'festival', budget: 100000 });
                toast.success('Campaign launched!');
              }}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Launch
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'active', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCampaignStatusFilter(st)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                    campaignStatusFilter === st
                      ? 'bg-[#F97316] text-white'
                      : 'bg-orange-50/70 text-slate-600 hover:bg-orange-100 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-slate-500">
                <span>From</span>
                <input
                  type="date"
                  value={campaignFromDate}
                  onChange={(e) => setCampaignFromDate(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1.5 text-slate-500">
                <span>To</span>
                <input
                  type="date"
                  value={campaignToDate}
                  onChange={(e) => setCampaignToDate(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              {(campaignFromDate || campaignToDate || campaignStatusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setCampaignStatusFilter('all');
                    setCampaignFromDate('');
                    setCampaignToDate('');
                  }}
                  className="text-xs font-semibold text-[#F97316] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-orange-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No campaigns match the selected status or date range.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredCampaigns.map((c) => (
              <div key={c.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-bold">{c.name}</h3>
                    <p className="text-xs text-slate-500">{c.description}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-orange-50/70 p-3 text-center text-xs dark:bg-slate-800">
                  <div>
                    <p className="text-slate-500">Conversions</p>
                    <p className="font-bold">{c.metrics.conversions}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Revenue</p>
                    <p className="font-bold">{formatCurrency(c.metrics.revenue)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">ROI</p>
                    <p className="font-bold text-[#16A34A]">{c.metrics.roi}x</p>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = c.status === 'active' ? 'paused' : 'active';
                      updateCampaignStatus(c.id, next);
                      toast.info(`Campaign ${next}`);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-700"
                  >
                    {c.status === 'active' ? 'Pause Campaign' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'coupons' && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Code (e.g. DIWALI150)"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Coupon Name"
              value={newCoupon.name}
              onChange={(e) => setNewCoupon({ ...newCoupon, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              placeholder="Discount ₹"
              value={newCoupon.value}
              onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="number"
              placeholder="Min Order ₹"
              value={newCoupon.minimumOrder}
              onChange={(e) => setNewCoupon({ ...newCoupon, minimumOrder: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                const code = newCoupon.code.trim().toUpperCase();
                if (!code || !newCoupon.name.trim()) {
                  toast.error('Please enter both a coupon code and name.');
                  return;
                }
                if (newCoupon.value <= 0) {
                  toast.error('Discount value must be greater than ₹0.');
                  return;
                }
                if (coupons.some((cp) => cp.code.toUpperCase() === code)) {
                  toast.error(`Coupon code ${code} already exists.`);
                  return;
                }
                addCoupon({
                  code,
                  name: newCoupon.name.trim(),
                  description: `Flat ₹${newCoupon.value} off above ₹${newCoupon.minimumOrder}`,
                  type: 'fixed',
                  value: newCoupon.value,
                  minimumOrder: newCoupon.minimumOrder,
                  usageLimit: 1000,
                  userLimit: 3,
                  validFrom: new Date().toISOString(),
                  validUntil: '2027-02-28T23:59:59.000Z',
                  isActive: true,
                });
                setNewCoupon({ code: '', name: '', value: 100, minimumOrder: 399 });
                toast.success('Coupon created & synced to Checkout!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              Create Coupon
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {coupons.map((cp) => (
              <div key={cp.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-bold text-[#F97316]">{cp.code}</span>
                  <StatusBadge status={cp.isActive ? 'active' : 'paused'} />
                </div>
                <p className="mt-2 font-semibold text-sm">{cp.name}</p>
                <p className="mt-1 text-xs text-slate-500">{cp.description}</p>
                <p className="mt-2 text-xs text-slate-400">Used {cp.usedCount} / {cp.usageLimit}</p>
                <button
                  type="button"
                  onClick={() => toggleCouponActive(cp.id)}
                  className="mt-3 w-full rounded-xl border border-slate-200 py-1.5 text-xs font-bold dark:border-slate-700"
                >
                  {cp.isActive ? 'Disable Coupon' : 'Enable Coupon'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'banners' && (
        <div className="space-y-6">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <input
              placeholder="Banner Headline"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Offer Subtitle"
              value={newBanner.subtitle}
              onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="Badge (e.g. DIWALI)"
              value={newBanner.badge}
              onChange={(e) => setNewBanner({ ...newBanner, badge: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newBanner.title) return;
                addBanner({
                  ...newBanner,
                  ctaText: 'Order Now',
                  ctaLink: '/explore/restaurants',
                  image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1000',
                  themeColor: '#F97316',
                  isActive: true,
                  validUntil: '2027-01-31',
                });
                setNewBanner({ title: '', subtitle: '', badge: 'FESTIVAL' });
                toast.success('Promotional banner added!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add Banner
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {banners.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <span className="text-[11px] font-bold text-[#F97316]">{b.badge}</span>
                  <h3 className="font-heading text-base font-bold">{b.title}</h3>
                  <p className="text-xs text-slate-500">{b.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleBannerActive(b.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold text-white ${b.isActive ? 'bg-[#16A34A]' : 'bg-slate-500'}`}
                >
                  {b.isActive ? 'Live' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>

          <div>
            <h2 className="mb-3 font-heading text-base font-bold">Featured Restaurants on Home Page</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {restaurants.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <p className="font-semibold text-sm">{r.name}</p>
                    <p className="text-xs text-slate-500">★ {r.rating}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateRestaurantProfile(r.id, { isFeatured: !r.isFeatured });
                      toast.info(`${r.name} featured status updated`);
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      r.isFeatured ? 'bg-[#FACC15] text-slate-900' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" /> {r.isFeatured ? 'Featured' : 'Standard'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'loyalty' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Referral Programs</h2>
            {referrals.map((r) => (
              <div key={r.id} className="mt-3 rounded-xl bg-orange-50/70 p-4 text-sm dark:bg-slate-800">
                <p className="font-bold">{r.name}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Referrer: ₹{r.referrerReward} • Referee: ₹{r.refereeReward} (Min Order ₹{r.minOrderAmount})
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Loyalty Tier Catalog</h2>
            <div className="mt-3 space-y-2.5">
              {loyaltyRewards.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="font-bold">{l.title}</p>
                    <p className="text-slate-500">{l.description}</p>
                  </div>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-700">{l.pointsRequired} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'segments' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-heading text-base font-bold">Customer Segments</h2>
            <div className="mt-4 space-y-3 text-sm">
              {campaigns.map((c) => (
                <div key={c.targetAudience.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                  <div>
                    <p className="font-bold">{c.targetAudience.name}</p>
                    <p className="text-xs text-slate-500">Channels: {c.channels.join(', ')}</p>
                  </div>
                  <span className="font-heading font-bold text-[#F97316]">{c.targetAudience.userCount.toLocaleString('en-IN')} users</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold">
              <Bell className="h-4 w-4 text-[#F97316]" /> Push Promotional Notification
            </h2>
            <input
              placeholder="Push Notification Title"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              placeholder="Promo message sent to customer notifications..."
              value={promoMsg}
              onChange={(e) => setPromoMsg(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!promoTitle || !promoMsg) return;
                broadcastPromoNotification(promoTitle, promoMsg);
                setPromoTitle('');
                setPromoMsg('');
                toast.success('Promotional notification sent to customers!');
              }}
              className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white"
            >
              Send Campaign Push
            </button>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 font-heading text-base font-bold">Campaign ROI Comparison</h2>
          <OrdersBarChart data={CAMPAIGN_PERF} color="#F97316" height={300} />
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-lg rounded-2xl border border-orange-100 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Marketing Frequency Caps</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Customers receive at most 2 promotional push notifications per day to prevent notification fatigue.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
