'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/utils';

export function KPICard({
  title,
  value,
  subtitle,
  trend,
  icon,
  accent = 'orange',
  className,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: { value: string; positive?: boolean };
  icon?: ReactNode;
  accent?: 'orange' | 'green' | 'navy' | 'gold';
  className?: string;
}) {
  const accentMap = {
    orange: 'bg-orange-50 text-[#F97316] dark:bg-orange-500/15',
    green: 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-500/15',
    navy: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    gold: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  }[accent];

  return (
    <div
      className={cn(
        'rounded-2xl border border-orange-100/80 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </div>
        {icon && <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', accentMap)}>{icon}</div>}
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          {trend ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 font-semibold',
                trend.positive !== false ? 'text-[#16A34A]' : 'text-rose-600'
              )}
            >
              {trend.positive !== false ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {trend.value}
            </span>
          ) : (
            <span />
          )}
          {subtitle && <span className="text-slate-500 dark:text-slate-400">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 w-full animate-pulse rounded-xl bg-orange-100/60 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-[#F97316] dark:bg-orange-500/15">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h4 className="mt-3 font-heading text-base font-semibold text-slate-900 dark:text-white">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Unable to load the requested view right now.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20">
      <AlertCircle className="h-10 w-10 text-rose-500" />
      <h4 className="mt-3 font-heading text-base font-semibold text-slate-900 dark:text-white">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      )}
    </div>
  );
}
