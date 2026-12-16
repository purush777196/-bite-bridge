'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useAuthStore } from '@/stores/authStore';
import { DEMO_ACCOUNTS_META } from '@/mocks';
import { ROLE_LABELS, ROLE_ROUTES } from '@/constants';
import type { UserRole } from '@/types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const { loginWithCredentials, loginAsRole } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'customer@bitebridge.com',
      password: 'demo123',
      rememberMe: true,
    },
  });

  const onSubmit = (data: LoginForm) => {
    const res = loginWithCredentials(data.email, data.password, data.rememberMe);
    if (!res.success || !res.user) {
      toast.error(res.error ?? 'Login failed');
      return;
    }
    toast.success(`Welcome back, ${res.user.name} (${ROLE_LABELS[res.user.role]})`);
    const target = redirectParam && redirectParam.startsWith('/') ? redirectParam : ROLE_ROUTES[res.user.role];
    router.push(target);
  };

  const handleDemoRole = (role: UserRole) => {
    const user = loginAsRole(role, true);
    toast.success(`Signed in as ${user.name} — ${ROLE_LABELS[role]}`);
    router.push(ROLE_ROUTES[role]);
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6 lg:grid lg:grid-cols-12 lg:px-8">
      {/* Left: Form */}
      <div className="lg:col-span-5">
        <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              Non-Production Demo Authentication
            </p>
            <p className="mt-1 opacity-90">
              Sessions are persisted locally in your browser using Zustand & LocalStorage for frontend demonstration only.
            </p>
          </div>

          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">Sign in to BiteBridge</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Use any demo role credentials (password: <code className="font-semibold text-[#F97316]">demo123</code>) or pick a role card on the right.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  {...register('email')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="you@bitebridge.com"
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
                <input type="checkbox" {...register('rememberMe')} className="rounded accent-[#F97316]" />
                Remember me
              </label>
              <Link href="/forgot-password" className="font-semibold text-[#F97316] hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 transition hover:bg-[#EA580C] disabled:opacity-60"
            >
              Sign In <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New to BiteBridge?{' '}
            <Link href="/register" className="font-semibold text-[#F97316] hover:underline">
              Create demo account
            </Link>
          </p>
        </div>
      </div>

      {/* Right: 10 Demo Roles */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                <Sparkles className="h-3.5 w-3.5" /> 1-Click Instant Role Access
              </span>
              <h2 className="mt-1 font-heading text-xl font-bold text-slate-900 dark:text-white">
                Explore All 10 Dashboards
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316] dark:bg-orange-500/15">
              <ShieldCheck className="h-3.5 w-3.5" /> Shared Mock State
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {DEMO_ACCOUNTS_META.map((acc) => (
              <div
                key={acc.role}
                className="flex flex-col justify-between rounded-2xl border border-orange-100 bg-orange-50/40 p-4 transition hover:border-[#F97316] hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                      {ROLE_LABELS[acc.role]}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#F97316] shadow-xs dark:bg-slate-900">
                      {acc.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{acc.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-slate-400">{acc.email}</p>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDemoRole(acc.role)}
                    className="flex-1 rounded-xl bg-[#0F172A] py-2 text-xs font-semibold text-white transition hover:bg-[#F97316] dark:bg-slate-700"
                  >
                    Enter {ROLE_LABELS[acc.role]}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValue('email', acc.email);
                      setValue('password', 'demo123');
                      toast.info(`Filled credentials for ${acc.email}`);
                    }}
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  >
                    Fill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm">Loading authentication portal...</div>}>
        <LoginContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
