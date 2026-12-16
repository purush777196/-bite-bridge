'use client';

import Link from 'next/link';
import { cn } from '@/utils';

interface BrandLogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ href = '/', size = 'md', showTagline = false, className }: BrandLogoProps) {
  const sizes = {
    sm: { box: 'h-8 w-8', text: 'text-lg', sub: 'text-[10px]' },
    md: { box: 'h-10 w-10', text: 'text-xl', sub: 'text-xs' },
    lg: { box: 'h-12 w-12', text: 'text-2xl', sub: 'text-xs' },
  }[size];

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#16A34A] text-white shadow-md shadow-orange-500/25',
          sizes.box
        )}
      >
        <svg viewBox="0 0 32 32" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M5 21C8.5 13 13 10 16 10C19 10 23.5 13 27 21"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M4 21H28" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="8" r="2.2" fill="#FACC15" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className={cn('font-heading font-bold tracking-tight text-slate-900 dark:text-white', sizes.text)}>
          Bite<span className="text-[#F97316]">Bridge</span>
        </span>
        {showTagline && (
          <span className={cn('text-slate-500 dark:text-slate-400 font-medium', sizes.sub)}>
            Kitchens to Doorsteps
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
