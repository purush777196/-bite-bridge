'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bike, CheckCircle2, Clock, IndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { mockApiService } from '@/services/mockService';
import { CITIES, VEHICLE_TYPES } from '@/constants';

const riderSchema = z.object({
  fullName: z.string().min(2, 'Full name required'),
  email: z.string().email('Valid email required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, '10-digit Indian mobile number required'),
  city: z.string().min(2),
  vehicleType: z.string().min(2),
});

type RiderForm = z.infer<typeof riderSchema>;

export default function DeliveryPartnerPage() {
  const [refId, setRefId] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RiderForm>({
    resolver: zodResolver(riderSchema),
    defaultValues: { city: 'Bangalore', vehicleType: 'scooter' },
  });

  const onSubmit = async (data: RiderForm) => {
    const res = await mockApiService.submitPartnerInquiry({
      type: 'delivery',
      name: data.fullName,
      email: data.email,
      phone: data.phone,
      city: data.city,
    });
    toast.success(res.message);
    setRefId(res.referenceId);
    reset();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-[#16A34A]">
            <Bike className="h-3.5 w-3.5" /> BiteBridge Fleet
          </span>
          <h1 className="font-heading text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
            Earn up to ₹35,000/month Delivering Smiles
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Flexible shifts, instant payout tracking, 100% customer tips, and smart zone routing across major Indian metros.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <IndianRupee className="h-5 w-5 text-[#16A34A]" />
              <h3 className="mt-2 font-heading text-sm font-bold">Weekly Instant Payouts</h3>
              <p className="mt-1 text-xs text-slate-500">Transparent per-order fee + distance bonus + surge pay.</p>
            </div>
            <div className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Clock className="h-5 w-5 text-[#F97316]" />
              <h3 className="mt-2 font-heading text-sm font-bold">Go Online Anytime</h3>
              <p className="mt-1 text-xs text-slate-500">Toggle availability directly from your Rider Dashboard.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {refId ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
                <h2 className="mt-3 font-heading text-xl font-bold">Rider Application Received!</h2>
                <p className="mt-1 text-sm text-slate-500">Application Reference: {refId}</p>
                <button
                  type="button"
                  onClick={() => setRefId(null)}
                  className="mt-5 rounded-xl bg-[#16A34A] px-5 py-2 text-sm font-bold text-white"
                >
                  Apply Again
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">Delivery Partner Signup</h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Full Name</label>
                  <input
                    {...register('fullName')}
                    placeholder="Karthik Reddy"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Email</label>
                    <input
                      type="email"
                      {...register('email')}
                      placeholder="rider@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Mobile Number</label>
                    <input
                      {...register('phone')}
                      placeholder="9900112233"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">City</label>
                    <select
                      {...register('city')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Vehicle Type</label>
                    <select
                      {...register('vehicleType')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {VEHICLE_TYPES.map((v) => (
                        <option key={v.value} value={v.value}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-[#16A34A] py-3 text-sm font-bold text-white hover:bg-[#15803D]"
                >
                  Apply as Delivery Partner
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
