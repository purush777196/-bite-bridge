import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-orange-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-heading text-3xl font-bold text-slate-900 dark:text-white">Terms & Conditions</h1>
          <p className="mt-2 text-xs text-slate-500">Last Updated: December 16, 2026</p>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              Welcome to BiteBridge. By interacting with this demo platform, you acknowledge that all orders, INR transactions, OTP verifications, GST invoices, and AI demand predictions are simulated for UI/UX evaluation.
            </p>
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">1. Demo Authentication</h2>
            <p>
              Role switching and demo logins are non-production controls meant for reviewing the 10 role-based operational workflows.
            </p>
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">2. Simulated Payments & Refunds</h2>
            <p>
              No real payment gateways (UPI, Cards, Wallets) are connected. Simulated payments never charge real financial accounts.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
