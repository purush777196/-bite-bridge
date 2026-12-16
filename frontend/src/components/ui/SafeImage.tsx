'use client';

import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '@/utils';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 via-amber-50 to-emerald-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 text-[#F97316]',
          className
        )}
      >
        <UtensilsCrossed className="h-8 w-8 opacity-75" />
        <span className="mt-1.5 max-w-[85%] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={cn('object-cover', className)}
    />
  );
}
