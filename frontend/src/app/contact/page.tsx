'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { mockApiService } from '@/services/mockService';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().email('Enter a valid email'),
  subject: z.string().min(4, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type ContactForm = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (data: ContactForm) => {
    const res = await mockApiService.submitContactForm(data);
    toast.success(res.message);
    setSubmittedRef(res.ticketRef);
    reset();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F97316]">Get in Touch</p>
            <h1 className="mt-1 font-heading text-3xl font-bold text-slate-900 dark:text-white">Contact BiteBridge</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Questions about onboarding your kitchen, fleet partnerships, or enterprise food ordering? Send us a note.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
              <MapPin className="h-5 w-5 text-[#F97316]" /> 100 Feet Road, Indiranagar, Bangalore 560038
            </p>
            <p className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
              <Phone className="h-5 w-5 text-[#16A34A]" /> +91 80 4568 9000
            </p>
            <p className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
              <Mail className="h-5 w-5 text-[#F97316]" /> care@bitebridge.in
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {submittedRef ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
                <h2 className="mt-3 font-heading text-xl font-bold text-slate-900 dark:text-white">Message Sent!</h2>
                <p className="mt-1 text-sm text-slate-500">Reference ID: {submittedRef}</p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="mt-5 rounded-xl bg-[#F97316] px-5 py-2 text-sm font-bold text-white"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Name</label>
                    <input
                      {...register('name')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      placeholder="Your full name"
                    />
                    {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Email</label>
                    <input
                      type="email"
                      {...register('email')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      placeholder="you@example.com"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Subject</label>
                  <input
                    {...register('subject')}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="How can we help?"
                  />
                  {errors.subject && <p className="mt-1 text-xs text-rose-600">{errors.subject.message}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">Message</label>
                  <textarea
                    rows={4}
                    {...register('message')}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="Share details..."
                  />
                  {errors.message && <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white hover:bg-[#EA580C] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" /> Send Message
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
