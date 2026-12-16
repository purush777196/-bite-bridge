import Link from 'next/link';
import { UtensilsCrossed } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-[#F97316]">
          <UtensilsCrossed className="h-8 w-8" />
        </div>
        <p className="mt-5 font-heading text-5xl font-extrabold text-[#F97316]">404</p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900 dark:text-white">
          This Kitchen Page Isn&apos;t on the Menu
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          The route you requested could not be found. Explore active restaurants or sign in to one of our 10 dashboards.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/" className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#EA580C]">
            Back Home
          </Link>
          <Link
            href="/explore/restaurants"
            className="rounded-xl border border-orange-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-orange-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Browse Restaurants
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
