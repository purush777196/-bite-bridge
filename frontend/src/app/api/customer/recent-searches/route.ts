import { NextResponse } from 'next/server';
import {
  clearRecentSearches,
  getRecentSearches,
  saveRecentSearch,
} from '@/lib/recentSearchStoreServer';

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json({ searches: getRecentSearches(userId) });
}

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as { term?: string };
    const term = body.term?.trim() ?? '';
    if (term.length < 2) {
      return NextResponse.json({ error: 'Search term must be at least 2 characters.' }, { status: 400 });
    }
    return NextResponse.json({ searches: saveRecentSearch(userId, term) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  const term = new URL(req.url).searchParams.get('term') ?? undefined;
  return NextResponse.json({ searches: clearRecentSearches(userId, term) });
}
