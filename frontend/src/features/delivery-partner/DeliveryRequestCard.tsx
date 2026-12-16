'use client';

import type { ReactNode } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Delivery } from '@/types';
import { formatCurrency } from '@/utils';

interface DeliveryRequestCardProps {
  request: Delivery;
  actions?: ReactNode;
}

export function DeliveryRequestCard({ request, actions }: DeliveryRequestCardProps) {
  return (
    <div className="rounded-2xl border border-orange-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-heading text-base font-bold text-slate-900 dark:text-white">
            {request.orderNumber}
          </span>
          <StatusBadge status={request.status} />
        </div>
        <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-[#16A34A] dark:bg-emerald-500/15">
          Earn {formatCurrency(request.earnings)}
        </span>
      </div>

      <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F97316]" />
          <span>
            <strong>Pickup:</strong> {request.restaurantAddress.street}, {request.restaurantAddress.city}
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
          <span>
            <strong>Drop:</strong> {request.customerAddress.street}, {request.customerAddress.city} ({request.distance ?? 2.5} km)
          </span>
        </p>
      </div>

      {actions ? <div className="mt-4 flex gap-2">{actions}</div> : null}
    </div>
  );
}
