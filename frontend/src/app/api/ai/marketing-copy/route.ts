import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const COPY_SCHEMA = {
  type: 'object',
  properties: {
    campaignName: { type: 'string' },
    description: { type: 'string' },
    couponCode: { type: 'string' },
    couponName: { type: 'string' },
    bannerTitle: { type: 'string' },
    bannerSubtitle: { type: 'string' },
  },
  required: ['campaignName', 'description', 'couponCode', 'couponName', 'bannerTitle', 'bannerSubtitle'],
};

function buildFallbackCopy(goal: string, campaignType: string) {
  const words = goal
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const tag = (words[0] ?? 'BITE').slice(0, 6);
  const code = `${tag}150`;
  const titleGoal = goal.trim().slice(0, 48);

  return {
    mode: 'demo' as const,
    copy: {
      campaignName: `${titleGoal} (${campaignType.replace('_', ' ')})`,
      description: `Limited-time ${campaignType.replace('_', ' ')} push for "${titleGoal}" across top BiteBridge kitchens.`,
      couponCode: code,
      couponName: `${tag} Instant Saver`,
      bannerTitle: `${titleGoal} — Order Hot & Fresh`,
      bannerSubtitle: `Use code ${code} at checkout before the offer ends.`,
    },
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { goal?: string; campaignType?: string };
    const goal = body.goal?.trim();
    const campaignType = body.campaignType?.trim() || 'festival';

    if (!goal) {
      return NextResponse.json({ error: 'Please describe your campaign goal.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildFallbackCopy(goal, campaignType));
    }

    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      store: false,
      system_instruction:
        'You are BiteBridge Growth Copywriter. Generate crisp Indian food-delivery campaign copy, an uppercase alphanumeric couponCode (6-10 chars, no spaces), couponName, and banner copy.',
      input: `Campaign type: ${campaignType}\nGoal: ${goal}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: COPY_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text ?? '{}');
    return NextResponse.json({
      mode: 'gemini' as const,
      copy: {
        campaignName: String(parsed.campaignName ?? goal),
        description: String(parsed.description ?? ''),
        couponCode: String(parsed.couponCode ?? 'BITE150').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12),
        couponName: String(parsed.couponName ?? 'BiteBridge Offer'),
        bannerTitle: String(parsed.bannerTitle ?? goal),
        bannerSubtitle: String(parsed.bannerSubtitle ?? ''),
      },
    });
  } catch (err) {
    console.error('Gemini marketing copy error:', err);
    return NextResponse.json({ error: 'Unable to generate marketing copy right now.' }, { status: 500 });
  }
}
