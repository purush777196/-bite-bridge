'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Store, TrendingUp, Utensils } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { mockApiService } from '@/services/mockService';
import { CITIES } from '@/constants';

const partnerSchema = z.object({
  restaurantName: z.string().min(2, 'Restaurant name required'),
  ownerName: z.string().min(2, 'Owner name required'),
  email: z.string().email('Valid email required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, '10-digit Indian mobile number required'),
  city: z.string().min(2),
});

type PartnerForm = z.infer<typeof partnerSchema>;

export default function RestaurantPartnerPage() {
  const [refId, setRefId] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PartnerForm>({
    resolver: zodResolver(partnerSchema),
    defaultValues: { city: 'Bangalore' },
  });

  const onSubmit = async (data: PartnerForm) => {
    const res = await mockApiService.submitPartnerInquiry({
      type: 'restaurant',
      name: `${data.restaurantName} (${data.ownerName})`,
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
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#F97316]">
            <Store className="h-3.5 w-3.5" /> Partner With BiteBridge
          </span>
          <h1 className="font-heading text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
            Scale Your Restaurant Revenue with Smart Kitchen Routing
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Join 500+ culinary brands using BiteBridge for instant menu management, Kanban kitchen prep boards, weekly INR settlements, and AI demand insights.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <TrendingUp className="h-5 w-5 text-[#F97316]" />
              <h3 className="mt-2 font-heading text-sm font-bold">0% Commission Month 1</h3>
              <p className="mt-1 text-xs text-slate-500">Launch fast with onboarding and menu photography support.</p>
            </div>
            <div className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Utensils className="h-5 w-5 text-[#16A34A]" />
              <h3 className="mt-2 font-heading text-sm font-bold">Built-in KDS Board</h3>
              <p className="mt-1 text-xs text-slate-500">Synchronize front desk orders with line chefs in real time.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {refId ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
                <h2 className="mt-3 font-heading text-xl font-bold">Application Submitted!</h2>
                <p className="mt-1 text-sm text-slate-500">Onboarding Reference: {refId}</p>
                <button
                  type="button"
                  onClick={() => setRefId(null)}
                  className="mt-5 rounded-xl bg-[#F97316] px-5 py-2 text-sm font-bold text-white"
                >
                  Submit Another Kitchen
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white">Restaurant Registration</h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Restaurant Name</label>
                  <input
                    {...register('restaurantName')}
                    placeholder="Spice & Saffron Kitchen"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.restaurantName && <p className="mt-1 text-xs text-rose-600">{errors.restaurantName.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Owner / Manager Name</label>
                  <input
                    {...register('ownerName')}
                    placeholder="Vikram Malhotra"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.ownerName && <p className="mt-1 text-xs text-rose-600">{errors.ownerName.message}</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Email</label>
                    <input
                      type="email"
                      {...register('email')}
                      placeholder="owner@kitchen.in"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Phone</label>
                    <input
                      {...register('phone')}
                      placeholder="9845012345"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">City</label>
                  <select
                    {...register('city')}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-[#F97316] py-3 text-sm font-bold text-white hover:bg-[#EA580C]"
                >
                  Apply as Restaurant Partner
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
