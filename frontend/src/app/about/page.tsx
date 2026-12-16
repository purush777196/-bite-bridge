import Link from 'next/link';
import { Award, ChefHat, Layers, ShieldCheck, Truck, Users } from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-orange-100 bg-white p-8 shadow-sm sm:p-12 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Our Mission</p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
            Bridging the Gap Between Kitchens and Customers
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            BiteBridge unifies every stakeholder in modern food commerce into one real-time platform. From the diner customizing spice levels, to the chef watching the Kanban prep timer, to fleet dispatchers optimizing Bangalore delivery zones, and FinOps reconciling GST settlements in INR — every step stays synchronized.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Users, title: 'Customer First', desc: 'Transparent pricing, customizable menus, live timelines, and loyalty rewards.' },
              { icon: ChefHat, title: 'Kitchen Intelligence', desc: 'Real-time KDS boards, ingredient flags, and prep-time SLA tracking.' },
              { icon: Truck, title: 'Verified Fleet Ops', desc: 'OTP-verified doorstep handovers, zone surge controls, and fair rider payouts.' },
              { icon: ShieldCheck, title: 'Governance & Audit', desc: 'Role-based permissions, KYC partner approvals, and immutable audit trails.' },
              { icon: Award, title: 'FinOps Precision', desc: 'Automated INR commission calculation, settlements, and GST invoices.' },
              { icon: Layers, title: 'Simulated AI Insights', desc: 'Demand forecasting, churn risk, and sentiment dashboards ready for ML APIs.' },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-2xl border border-orange-100 bg-orange-50/40 p-5 dark:border-slate-800 dark:bg-slate-800/40">
                  <Icon className="h-6 w-6 text-[#F97316]" />
                  <h2 className="mt-3 font-heading text-base font-bold text-slate-900 dark:text-white">{card.title}</h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{card.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/login" className="rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#EA580C]">
              Try All 10 Demo Dashboards
            </Link>
            <Link
              href="/contact"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Contact Our Team
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
