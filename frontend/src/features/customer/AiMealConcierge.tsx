'use client';

import { useState } from 'react';
import { Loader2, Sparkles, UtensilsCrossed } from 'lucide-react';
import type { FoodItem, Restaurant } from '@/types';
import { formatCurrency } from '@/utils';

interface AiRecommendation {
  foodId: string;
  reason: string;
}

interface AiConciergeProps {
  foodItems: FoodItem[];
  restaurants: Restaurant[];
  onSelectFood: (item: FoodItem) => void;
}

const QUICK_PROMPTS = [
  'Spicy veg meal under ₹350',
  'High-protein comfort dinner',
  'Quick top-rated lunch',
  'Sweet dessert or chai treat',
];

export function AiMealConcierge({ foodItems, restaurants, onSelectFood }: AiConciergeProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [mode, setMode] = useState<'gemini' | 'demo' | null>(null);
  const [picks, setPicks] = useState<Array<{ item: FoodItem; reason: string; restaurantName: string }>>([]);

  async function askConcierge(queryText: string) {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    try {
      const available = foodItems.filter((f) => f.isAvailable);
      const restMap = new Map(restaurants.map((r) => [r.id, r.name]));
      const res = await fetch('/api/ai/meal-concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          items: available.map((f) => ({
            id: f.id,
            name: f.name,
            description: f.description,
            price: f.price,
            isVeg: f.isVeg,
            rating: f.rating,
            restaurantName: restMap.get(f.restaurantId) ?? 'Partner Kitchen',
            tags: f.tags,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not get recommendations.');
        return;
      }

      const itemMap = new Map(available.map((f) => [f.id, f]));
      const mapped = ((data.recommendations ?? []) as AiRecommendation[])
        .map((r) => {
          const item = itemMap.get(r.foodId);
          if (!item) return null;
          return {
            item,
            reason: r.reason,
            restaurantName: restMap.get(item.restaurantId) ?? 'Partner Kitchen',
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      setMode(data.mode ?? 'demo');
      setSummary(data.summary ?? null);
      setPicks(mapped);
    } catch {
      setError('Network error while contacting BiteBridge AI.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-50/70 p-4 shadow-sm dark:border-orange-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
              Gemini AI Meal Concierge
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Describe your craving, budget, or dietary mood to get instant dish picks
            </p>
          </div>
        </div>
        {mode && (
          <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#EA580C] dark:bg-orange-500/20 dark:text-orange-300">
            {mode === 'gemini' ? 'Live Gemini API' : 'Demo Matcher'}
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askConcierge(prompt);
        }}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Spicy veg dinner under ₹350 with fast delivery..."
          className="flex-1 rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F97316] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {loading ? 'Thinking...' : 'Ask Gemini'}
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => {
              setPrompt(qp);
              void askConcierge(qp);
            }}
            className="rounded-lg border border-orange-200/70 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {qp}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      {summary && (
        <div className="mt-3 space-y-2.5">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{summary}</p>
          {picks.length > 0 && (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {picks.map(({ item, reason, restaurantName }) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-orange-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`font-bold ${item.isVeg ? 'text-[#16A34A]' : 'text-rose-600'}`}>
                        {item.isVeg ? '● VEG' : '▲ NON-VEG'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(item.price)}</span>
                    </div>
                    <h3 className="mt-1 font-heading text-xs font-bold text-slate-900 dark:text-white">{item.name}</h3>
                    <p className="text-[11px] text-[#F97316]">{restaurantName}</p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectFood(item)}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-orange-50 py-1.5 text-[11px] font-bold text-[#F97316] transition hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
                  >
                    <UtensilsCrossed className="h-3 w-3" />
                    Order / Customize
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
