'use client';

import { useEffect } from 'react';
import { Leaf, Save } from 'lucide-react';
import { toast } from 'sonner';
import { DIETARY_LABELS, type DietaryPreference } from '@/lib/dietaryPreferences';

interface DietaryPreferencesBarProps {
  userId: string;
  selected: DietaryPreference[];
  onChange: (prefs: DietaryPreference[]) => void;
}

export function DietaryPreferencesBar({ userId, selected, onChange }: DietaryPreferencesBarProps) {
  const storageKey = `bitebridge_dietary_prefs_${userId}`;

  useEffect(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached) as DietaryPreference[];
        if (Array.isArray(parsed) && parsed.length > 0) onChange(parsed);
      }
    } catch {
      // ignore
    }

    fetch('/api/customer/dietary-preferences', { headers: { 'x-user-id': userId } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.preferences) && data.preferences.length > 0) {
          onChange(data.preferences);
          localStorage.setItem(storageKey, JSON.stringify(data.preferences));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, userId]);

  function togglePref(id: DietaryPreference) {
    const next = selected.includes(id) ? selected.filter((p) => p !== id) : [...selected, id];
    onChange(next);
  }

  async function saveProfile(prefsToSave: DietaryPreference[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefsToSave));
    } catch {
      // ignore
    }
    try {
      await fetch('/api/customer/dietary-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({ preferences: prefsToSave }),
      });
    } catch {
      // fallback persisted locally
    }
    toast.success(prefsToSave.length ? 'Dietary profile saved!' : 'Dietary filters cleared');
  }

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
          <Leaf className="h-4 w-4 text-[#16A34A]" /> Dietary Preferences
          <span className="font-normal text-slate-400">(restaurant-declared labels)</span>
        </span>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange([]);
                void saveProfile([]);
              }}
              className="text-[11px] font-semibold text-slate-400 hover:text-rose-500"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => void saveProfile(selected)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#16A34A] hover:bg-[#16A34A] hover:text-white dark:bg-emerald-500/15"
          >
            <Save className="h-3 w-3" /> Save Profile
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {DIETARY_LABELS.map((item) => {
          const active = selected.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => togglePref(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
