import { NextResponse } from 'next/server';
import {
  authorizeMarketingActor,
  createBanner,
  listBanners,
  updateBanner,
} from '@/lib/marketingStoreServer';

export async function GET(req: Request) {
  const activeOnly = new URL(req.url).searchParams.get('activeOnly') === 'true';
  return NextResponse.json({ banners: listBanners(activeOnly) });
}

export async function POST(req: Request) {
  const auth = authorizeMarketingActor(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = (await req.json()) as {
      title?: string;
      subtitle?: string;
      badge?: string;
      ctaText?: string;
      ctaLink?: string;
      validUntil?: string;
    };
    if (!body.title?.trim() || !body.subtitle?.trim() || !body.validUntil) {
      return NextResponse.json({ error: 'title, subtitle, and validUntil are required.' }, { status: 400 });
    }
    const result = createBanner({
      title: body.title,
      subtitle: body.subtitle,
      badge: body.badge,
      ctaText: body.ctaText,
      ctaLink: body.ctaLink,
      validUntil: body.validUntil,
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ banner: result.banner }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const auth = authorizeMarketingActor(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = (await req.json()) as { id?: string; isActive?: boolean; validUntil?: string };
    if (!body.id) return NextResponse.json({ error: 'Banner id is required.' }, { status: 400 });
    const result = updateBanner(body.id, { isActive: body.isActive, validUntil: body.validUntil });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ banner: result.banner });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
