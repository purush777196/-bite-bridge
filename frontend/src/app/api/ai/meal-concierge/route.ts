import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

interface CatalogCandidate {
  id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  rating: number;
  restaurantName: string;
  tags?: string[];
}

interface Recommendation {
  foodId: string;
  reason: string;
}

const RECOMMENDATION_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          foodId: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['foodId', 'reason'],
      },
    },
  },
  required: ['summary', 'recommendations'],
};

function buildFallbackRecommendations(prompt: string, items: CatalogCandidate[]) {
  const q = prompt.toLowerCase();
  const maxPriceMatch = q.match(/(?:under|below|max|<=?)\s*(?:rs\.?|inr|₹)?\s*(\d+)/i);
  const priceCap = maxPriceMatch ? Number(maxPriceMatch[1]) : Infinity;
  const wantsVeg = /\bveg\b|\bvegetarian\b|\bvegan\b/.test(q) && !/\bnon-?veg\b/.test(q);
  const terms = q.split(/\W+/).filter((t) => t.length > 2 && !['under', 'below', 'for', 'with', 'want', 'craving', 'meal'].includes(t));

  const scored = items
    .filter((item) => (!wantsVeg || item.isVeg) && item.price <= priceCap)
    .map((item) => {
      const haystack = `${item.name} ${item.description} ${item.restaurantName} ${(item.tags ?? []).join(' ')}`.toLowerCase();
      const hits = terms.filter((t) => haystack.includes(t)).length;
      return { item, score: hits * 10 + item.rating };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    mode: 'demo' as const,
    summary:
      scored.length > 0
        ? `Demo match for "${prompt}" (add GEMINI_API_KEY in .env.local for live Gemini reasoning).`
        : `No exact match under your filters; try raising your budget or broadening the craving.`,
    recommendations: scored.map(({ item }) => ({
      foodId: item.id,
      reason: `₹${item.price} • ★ ${item.rating} from ${item.restaurantName}`,
    })),
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { prompt?: string; items?: CatalogCandidate[] };
    const prompt = body.prompt?.trim();
    const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];

    if (!prompt) {
      return NextResponse.json({ error: 'Please describe what you are craving.' }, { status: 400 });
    }
    if (items.length === 0) {
      return NextResponse.json({ error: 'No available menu items to recommend.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildFallbackRecommendations(prompt, items));
    }

    const ai = new GoogleGenAI({ apiKey });
    const compactMenu = items.map((i) => ({
      id: i.id,
      name: i.name,
      price: i.price,
      veg: i.isVeg,
      rating: i.rating,
      restaurant: i.restaurantName,
      tags: i.tags ?? [],
      desc: i.description,
    }));

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      store: false,
      system_instruction:
        'You are BiteBridge AI Meal Concierge. Recommend up to 3 dishes strictly from the provided menu JSON using exact item id values. Keep summary and reasons concise and accurate to price, veg status, and tags.',
      input: `Customer request: ${prompt}\n\nAvailable menu JSON:\n${JSON.stringify(compactMenu)}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RECOMMENDATION_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text ?? '{}') as {
      summary?: string;
      recommendations?: Recommendation[];
    };

    const validIds = new Set(items.map((i) => i.id));
    const recommendations = (parsed.recommendations ?? [])
      .filter((r) => r && validIds.has(r.foodId))
      .slice(0, 3);

    return NextResponse.json({
      mode: 'gemini' as const,
      summary: parsed.summary ?? 'Here are top picks tailored to your craving.',
      recommendations,
    });
  } catch (err) {
    console.error('Gemini meal concierge error:', err);
    return NextResponse.json({ error: 'Unable to fetch AI recommendations right now.' }, { status: 500 });
  }
}
