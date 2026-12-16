'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSent(true);
    toast.success('Simulated reset link generated!');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
        <div className="w-full rounded-3xl border border-orange-100 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          {sent ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
              <h1 className="mt-4 font-heading text-xl font-bold text-slate-900 dark:text-white">Reset Link Ready (Demo)</h1>
              <p className="mt-2 text-sm text-slate-500">
                In a production environment we would email <strong>{email}</strong>. Proceed directly to the reset screen below.
              </p>
              <Link
                href="/reset-password"
                className="mt-6 inline-block w-full rounded-xl bg-[#F97316] py-3 text-center text-sm font-bold text-white hover:bg-[#EA580C]"
              >
                Continue to Reset Password
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">Forgot Password</h1>
              <p className="mt-1 text-sm text-slate-500">Enter your account email to simulate a password reset flow.</p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@bitebridge.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#F97316] py-3 text-sm font-bold text-white hover:bg-[#EA580C]"
                >
                  Send Reset Instructions
                </button>
              </form>
              <p className="mt-5 text-center text-sm text-slate-500">
                <Link href="/login" className="font-semibold text-[#F97316] hover:underline">
                  Back to Login
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
