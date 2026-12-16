'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function PublicFooter() {
  const [email, setEmail] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    toast.success(`Subscribed ${email} to BiteBridge offers & culinary updates!`);
    setEmail('');
  };

  return (
    <footer className="mt-auto border-t border-orange-100 bg-[#0F172A] text-slate-300 dark:border-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo size="md" className="[&_span]:text-white" />
            <p className="text-sm leading-relaxed text-slate-400">
              Bridging the Gap Between Kitchens and Customers with smart kitchen routing, verified OTP doorstep delivery, and transparent INR economics.
            </p>
            <div className="space-y-1.5 text-xs text-slate-400">
              <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-[#F97316]" /> Indiranagar, Bangalore 560038</p>
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#F97316]" /> +91 80 4568 9000</p>
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#F97316]" /> care@bitebridge.in</p>
            </div>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/explore/restaurants" className="hover:text-[#F97316] transition">Browse Restaurants</Link></li>
              <li><Link href="/explore/food" className="hover:text-[#F97316] transition">Explore Dishes</Link></li>
              <li><Link href="/about" className="hover:text-[#F97316] transition">About BiteBridge</Link></li>
              <li><Link href="/contact" className="hover:text-[#F97316] transition">Contact & Help</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Partners & Roles</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/partner/restaurant" className="hover:text-[#F97316] transition">Become a Restaurant Partner</Link></li>
              <li><Link href="/partner/delivery" className="hover:text-[#F97316] transition">Become a Delivery Partner</Link></li>
              <li><Link href="/login" className="hover:text-[#F97316] transition">10-Role Demo Portal</Link></li>
              <li><Link href="/privacy" className="hover:text-[#F97316] transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#F97316] transition">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Weekly Cravings Digest</h4>
            <p className="mt-3 text-sm text-slate-400">
              Get curated weekend food drops, festival coupons, and zero-delivery alerts.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Newsletter email"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#F97316]"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="flex shrink-0 items-center justify-center rounded-xl bg-[#F97316] px-4 text-white transition hover:bg-[#EA580C]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} BiteBridge Technologies Pvt. Ltd. Demo Frontend Build (Non-Production Auth).</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-slate-300">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-300">Terms</Link>
            <Link href="/login" className="hover:text-slate-300">Demo Access</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
