import { NextResponse } from 'next/server';
import {
  authorizeMarketingActor,
  createCampaign,
  listCampaigns,
  updateCampaignScheduleOrStatus,
} from '@/lib/marketingStoreServer';
import type { CampaignStatus, CampaignType } from '@/types';

export async function GET(req: Request) {
  const status = new URL(req.url).searchParams.get('status') ?? undefined;
  return NextResponse.json({ campaigns: listCampaigns(status) });
}

export async function POST(req: Request) {
  const auth = authorizeMarketingActor(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      type?: CampaignType;
      startDate?: string;
      endDate?: string;
      budget?: number;
      status?: CampaignStatus;
      channels?: string[];
    };
    if (!body.name?.trim() || !body.startDate || !body.endDate || typeof body.budget !== 'number') {
      return NextResponse.json(
        { error: 'name, startDate, endDate, and numeric budget are required.' },
        { status: 400 }
      );
    }

    const result = createCampaign({
      name: body.name,
      description: body.description,
      type: body.type ?? 'festival',
      startDate: body.startDate,
      endDate: body.endDate,
      budget: body.budget,
      status: body.status,
      channels: body.channels,
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ campaign: result.campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const auth = authorizeMarketingActor(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = (await req.json()) as {
      id?: string;
      status?: CampaignStatus;
      startDate?: string;
      endDate?: string;
    };
    if (!body.id) return NextResponse.json({ error: 'Campaign id is required.' }, { status: 400 });

    const result = updateCampaignScheduleOrStatus(body.id, {
      status: body.status,
      startDate: body.startDate,
      endDate: body.endDate,
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ campaign: result.campaign });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
