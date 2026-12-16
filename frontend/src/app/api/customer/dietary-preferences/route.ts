import { NextResponse } from 'next/server';
import {
  ALLOWED_DIETARY_PREFERENCES,
  getDietaryPreferences,
  saveDietaryPreferences,
  type DietaryPreference,
} from '@/lib/dietaryPreferences';

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json({ preferences: getDietaryPreferences(userId) });
}

export async function PUT(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { preferences?: unknown };
    if (!Array.isArray(body.preferences)) {
      return NextResponse.json({ error: 'preferences array is required.' }, { status: 400 });
    }
    const allowed = new Set<string>(ALLOWED_DIETARY_PREFERENCES);
    const invalid = body.preferences.find((p) => typeof p !== 'string' || !allowed.has(p));
    if (invalid !== undefined) {
      return NextResponse.json({ error: `Unsupported dietary preference: ${String(invalid)}` }, { status: 400 });
    }

    const saved = saveDietaryPreferences(userId, body.preferences as DietaryPreference[]);
    return NextResponse.json({ preferences: saved });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
