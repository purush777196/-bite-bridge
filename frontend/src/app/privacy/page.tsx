import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-orange-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-heading text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: December 16, 2026 • Frontend Demo Edition</p>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              This BiteBridge web application is a frontend demonstration prototype. No personal data is transmitted to external servers; all session tokens, carts, orders, and edits are persisted locally in your browser&apos;s LocalStorage.
            </p>
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">1. Data Stored Locally</h2>
            <p>
              Demo user profiles, delivery addresses, order state transitions, support chat messages, and theme preferences remain solely within browser storage under <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">bitebridge_*</code> keys.
            </p>
            <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">2. Clearing Data</h2>
            <p>
              You may restore initial demo datasets at any time using the &ldquo;Reset Demo Data&rdquo; button in any dashboard sidebar or by clearing browser site data.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
