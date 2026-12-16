'use client';

import { useState } from 'react';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import type { CampaignType } from '@/types';

export interface GeneratedMarketingCopy {
  campaignName: string;
  description: string;
  couponCode: string;
  couponName: string;
  bannerTitle: string;
  bannerSubtitle: string;
}

interface AiMarketingCopyGeneratorProps {
  campaignType: CampaignType;
  onApplyToCampaign: (name: string, description: string) => void;
  onApplyToCoupon: (code: string, name: string) => void;
}

const SAMPLE_GOALS = [
  'Weekend biryani feast for dinner orders',
  'Monsoon evening chai & snacks deal',
  'First-order welcome combo discount',
];

export function AiMarketingCopyGenerator({
  campaignType,
  onApplyToCampaign,
  onApplyToCoupon,
}: AiMarketingCopyGeneratorProps) {
  const [goal, setGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'gemini' | 'demo' | null>(null);
  const [copy, setCopy] = useState<GeneratedMarketingCopy | null>(null);

  async function generate(goalText: string) {
    const trimmed = goalText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/marketing-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: trimmed, campaignType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to generate copy.');
        return;
      }
      setMode(data.mode ?? 'demo');
      setCopy(data.copy ?? null);
    } catch {
      setError('Network error while generating marketing copy.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-50/70 p-4 dark:border-orange-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F97316] text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-white">
              Gemini AI Campaign & Coupon Copywriter
            </h3>
            <p className="text-xs text-slate-500">Generate campaign title, description, coupon code, and banner copy</p>
          </div>
        </div>
        {mode && (
          <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#EA580C] dark:bg-orange-500/20 dark:text-orange-300">
            {mode === 'gemini' ? 'Live Gemini API' : 'Demo Generator'}
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void generate(goal);
        }}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Describe offer goal (e.g. Friday night pizza combo for students)..."
          className="flex-1 rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-xs focus:border-[#F97316] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
        />
        <button
          type="submit"
          disabled={loading || !goal.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          {loading ? 'Generating...' : 'Generate Copy'}
        </button>
      </form>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {SAMPLE_GOALS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGoal(g);
              void generate(g);
            }}
            className="rounded-lg border border-orange-200/70 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#F97316] hover:text-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {g}
          </button>
        ))}
      </div>

      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}

      {copy && (
        <div className="mt-3 rounded-xl border border-orange-100 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-slate-400">Campaign Draft</p>
              <p className="font-bold text-slate-900 dark:text-white">{copy.campaignName}</p>
              <p className="mt-0.5 text-slate-500">{copy.description}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400">Coupon & Banner</p>
              <p className="font-mono font-bold text-[#F97316]">
                {copy.couponCode} • <span className="font-sans text-slate-700 dark:text-slate-300">{copy.couponName}</span>
              </p>
              <p className="mt-0.5 text-slate-500">{copy.bannerTitle}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApplyToCampaign(copy.campaignName, copy.description)}
              className="rounded-lg bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-[#F97316] hover:bg-[#F97316] hover:text-white dark:bg-orange-500/15"
            >
              Fill Campaign Form
            </button>
            <button
              type="button"
              onClick={() => onApplyToCoupon(copy.couponCode, copy.couponName)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              Fill Coupon Form & Open Coupons
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
