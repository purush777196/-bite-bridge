const MAX_RECENT_SEARCHES = 8;
const searchesByUser = new Map<string, string[]>();

export function getRecentSearches(userId: string): string[] {
  return [...(searchesByUser.get(userId) ?? [])];
}

export function saveRecentSearch(userId: string, rawTerm: string): string[] {
  const term = rawTerm.trim();
  if (term.length < 2 || term.length > 60) {
    return getRecentSearches(userId);
  }
  const existing = searchesByUser.get(userId) ?? [];
  const filtered = existing.filter((t) => t.toLowerCase() !== term.toLowerCase());
  const next = [term, ...filtered].slice(0, MAX_RECENT_SEARCHES);
  searchesByUser.set(userId, next);
  return [...next];
}

export function clearRecentSearches(userId: string, term?: string): string[] {
  if (!term) {
    searchesByUser.delete(userId);
    return [];
  }
  const normalized = term.trim().toLowerCase();
  const next = (searchesByUser.get(userId) ?? []).filter((t) => t.toLowerCase() !== normalized);
  searchesByUser.set(userId, next);
  return [...next];
}
