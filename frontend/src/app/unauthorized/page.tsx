'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useAuthStore } from '@/stores/authStore';
import { ROLE_LABELS, ROLE_ROUTES } from '@/constants';
import type { UserRole } from '@/types';

function UnauthorizedContent() {
  const router = useRouter();
  const params = useSearchParams();
  const expected = params.get('expected') as UserRole | null;
  const current = params.get('current') as UserRole | null;
  const loginAsRole = useAuthStore((s) => s.loginAsRole);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-16">
      <div className="w-full rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xl dark:border-rose-900/40 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-heading text-2xl font-bold text-slate-900 dark:text-white">Role Access Required</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          You are currently signed in as{' '}
          <strong>{current ? ROLE_LABELS[current] ?? current : 'Guest'}</strong>, while this dashboard requires{' '}
          <strong>{expected ? ROLE_LABELS[expected] ?? expected : 'a different role'}</strong>.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {expected && ROLE_ROUTES[expected] && (
            <button
              type="button"
              onClick={() => {
                loginAsRole(expected);
                toast.success(`Switched demo session to ${ROLE_LABELS[expected]}`);
                router.push(ROLE_ROUTES[expected]);
              }}
              className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#EA580C]"
            >
              Switch to {ROLE_LABELS[expected]} Demo
            </button>
          )}
          {current && ROLE_ROUTES[current] && (
            <Link
              href={ROLE_ROUTES[current]}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Return to My Dashboard
            </Link>
          )}
          <Link
            href="/login"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Login Portal
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm">Loading...</div>}>
        <UnauthorizedContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
