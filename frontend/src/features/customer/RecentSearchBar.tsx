'use client';

import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';

interface RecentSearchBarProps {
  userId: string;
  currentQuery: string;
  onSelectQuery: (term: string) => void;
}

export function RecentSearchBar({ userId, currentQuery, onSelectQuery }: RecentSearchBarProps) {
  const storageKey = `bitebridge_recent_searches_${userId}`;
  const [terms, setTerms] = useState<string[]>([]);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) setTerms(JSON.parse(cached) as string[]);
    } catch {
      // ignore localStorage parse errors
    }

    fetch('/api/customer/recent-searches', { headers: { 'x-user-id': userId } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.searches) && data.searches.length > 0) {
          setTerms(data.searches);
          localStorage.setItem(storageKey, JSON.stringify(data.searches));
        }
      })
      .catch(() => {});
  }, [storageKey, userId]);

  useEffect(() => {
    const trimmed = currentQuery.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(() => {
      setTerms((prev) => {
        const next = [trimmed, ...prev.filter((t) => t.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      fetch('/api/customer/recent-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({ term: trimmed }),
      }).catch(() => {});
    }, 650);
    return () => clearTimeout(timer);
  }, [currentQuery, storageKey, userId]);

  function removeTerm(term?: string) {
    setTerms((prev) => {
      const next = term ? prev.filter((t) => t.toLowerCase() !== term.toLowerCase()) : [];
      try {
        if (next.length === 0) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    const url = term
      ? `/api/customer/recent-searches?term=${encodeURIComponent(term)}`
      : '/api/customer/recent-searches';
    fetch(url, { method: 'DELETE', headers: { 'x-user-id': userId } }).catch(() => {});
  }

  if (terms.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-orange-100 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
        <Clock className="h-3.5 w-3.5 text-[#F97316]" /> Recent:
      </span>
      {terms.map((term) => (
        <span
          key={term}
          className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <button type="button" onClick={() => onSelectQuery(term)} className="hover:text-[#F97316]">
            {term}
          </button>
          <button
            type="button"
            onClick={() => removeTerm(term)}
            aria-label={`Remove ${term}`}
            className="text-slate-400 hover:text-rose-500"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => removeTerm()}
        className="ml-auto text-[11px] font-semibold text-slate-400 hover:text-rose-500"
      >
        Clear all
      </button>
    </div>
  );
}
