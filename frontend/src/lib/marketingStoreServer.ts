import { MOCK_BANNERS, MOCK_CAMPAIGNS } from '@/mocks/engagement';
import { DEMO_USERS } from '@/mocks/users';
import type { Campaign, CampaignStatus, CampaignType, PromotionalBanner } from '@/types';
import { generateId } from '@/utils';

const campaigns = new Map<string, Campaign>(MOCK_CAMPAIGNS.map((c) => [c.id, { ...c }]));
const banners = new Map<string, PromotionalBanner>(MOCK_BANNERS.map((b) => [b.id, { ...b }]));

export function authorizeMarketingActor(
  req: Request
): { ok: true; actorId: string } | { ok: false; status: number; error: string } {
  const actorId = req.headers.get('x-user-id')?.trim();
  const headerRole = req.headers.get('x-user-role')?.trim();
  if (!actorId && !headerRole) {
    return { ok: false, status: 401, error: 'Authentication required (x-user-id).' };
  }
  const matchedUser = actorId ? DEMO_USERS.find((u) => u.id === actorId) : undefined;
  const role = headerRole || matchedUser?.role;
  if (role !== 'marketing' && role !== 'admin') {
    return { ok: false, status: 403, error: 'Forbidden: marketing or admin role required.' };
  }
  return { ok: true, actorId: actorId ?? `role:${role}` };
}

export function listCampaigns(status?: string): Campaign[] {
  return Array.from(campaigns.values()).filter((c) => !status || c.status === status);
}

export function createCampaign(input: {
  name: string;
  description?: string;
  type: CampaignType;
  startDate: string;
  endDate: string;
  budget: number;
  status?: CampaignStatus;
  channels?: string[];
}): { ok: true; campaign: Campaign } | { ok: false; status: number; error: string } {
  const startMs = Date.parse(input.startDate);
  const endMs = Date.parse(input.endDate);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return { ok: false, status: 400, error: 'Valid startDate and endDate (endDate >= startDate) are required.' };
  }
  if (input.budget <= 0) {
    return { ok: false, status: 400, error: 'Campaign budget must be greater than 0.' };
  }

  const now = new Date().toISOString();
  const status: CampaignStatus = input.status ?? (startMs > Date.now() ? 'scheduled' : 'active');
  const campaign: Campaign = {
    id: generateId('camp-'),
    name: input.name.trim(),
    description: input.description?.trim() || 'Scheduled BiteBridge marketing campaign.',
    type: input.type,
    status,
    startDate: input.startDate,
    endDate: input.endDate,
    budget: input.budget,
    spent: 0,
    targetAudience: { id: 'seg-all', name: 'All Active Diners', criteria: {}, userCount: 24000 },
    channels: input.channels?.length ? input.channels : ['Push', 'In-App Banner'],
    metrics: { impressions: 0, clicks: 0, conversions: 0, revenue: 0, roi: 0 },
    createdAt: now,
    updatedAt: now,
  };
  campaigns.set(campaign.id, campaign);
  return { ok: true, campaign };
}

export function updateCampaignScheduleOrStatus(
  id: string,
  patch: { status?: CampaignStatus; startDate?: string; endDate?: string }
): { ok: true; campaign: Campaign } | { ok: false; status: number; error: string } {
  const existing = campaigns.get(id);
  if (!existing) return { ok: false, status: 404, error: 'Campaign not found.' };

  const startDate = patch.startDate ?? existing.startDate;
  const endDate = patch.endDate ?? existing.endDate;
  if (Date.parse(endDate) < Date.parse(startDate)) {
    return { ok: false, status: 400, error: 'endDate cannot be earlier than startDate.' };
  }

  const updated: Campaign = {
    ...existing,
    ...(patch.status ? { status: patch.status } : {}),
    startDate,
    endDate,
    updatedAt: new Date().toISOString(),
  };
  campaigns.set(id, updated);
  return { ok: true, campaign: updated };
}

export function listBanners(activeOnly: boolean): PromotionalBanner[] {
  return Array.from(banners.values()).filter((b) => !activeOnly || b.isActive);
}

export function createBanner(input: {
  title: string;
  subtitle: string;
  badge?: string;
  ctaText?: string;
  ctaLink?: string;
  validUntil: string;
}): { ok: true; banner: PromotionalBanner } | { ok: false; status: number; error: string } {
  if (Number.isNaN(Date.parse(input.validUntil))) {
    return { ok: false, status: 400, error: 'Valid validUntil ISO date is required.' };
  }
  const banner: PromotionalBanner = {
    id: generateId('ban-'),
    title: input.title.trim(),
    subtitle: input.subtitle.trim(),
    badge: input.badge?.trim() || 'PROMO',
    ctaText: input.ctaText?.trim() || 'Explore Offers',
    ctaLink: input.ctaLink?.trim() || '/customer',
    image: '/images/banner-promo.jpg',
    themeColor: '#F97316',
    isActive: true,
    validUntil: input.validUntil,
  };
  banners.set(banner.id, banner);
  return { ok: true, banner };
}

export function updateBanner(
  id: string,
  patch: { isActive?: boolean; validUntil?: string }
): { ok: true; banner: PromotionalBanner } | { ok: false; status: number; error: string } {
  const existing = banners.get(id);
  if (!existing) return { ok: false, status: 404, error: 'Banner not found.' };
  if (patch.validUntil !== undefined && Number.isNaN(Date.parse(patch.validUntil))) {
    return { ok: false, status: 400, error: 'Invalid validUntil date.' };
  }
  const updated: PromotionalBanner = {
    ...existing,
    ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    ...(patch.validUntil !== undefined ? { validUntil: patch.validUntil } : {}),
  };
  banners.set(id, updated);
  return { ok: true, banner: updated };
}
