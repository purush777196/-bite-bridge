'use client';

import { useState } from 'react';
import { IndianRupee, Info, ShoppingBag, Store } from 'lucide-react';
import { toast } from 'sonner';
import { usePlatformStore } from '@/stores/platformStore';
import type { Restaurant } from '@/types';
import { formatCurrency } from '@/utils';
import {
  evaluateMinimumOrderRequirement,
  validateMinimumOrderConfig,
  type OrderFulfillmentType,
} from '@/utils/minimumOrder';

interface MinimumOrderSettingsCardProps {
  restaurant: Restaurant;
}

export function MinimumOrderSettingsCard({ restaurant }: MinimumOrderSettingsCardProps) {
  const { updateRestaurantMinimumOrder } = usePlatformStore();

  const [enabled, setEnabled] = useState<boolean>(restaurant.minimumOrderEnabled ?? true);
  const [deliveryMinInput, setDeliveryMinInput] = useState<string>(String(restaurant.minimumOrder));
  const [pickupMinInput, setPickupMinInput] = useState<string>(
    String(restaurant.pickupMinimumOrder ?? 0)
  );
  const [sampleOrderType, setSampleOrderType] = useState<OrderFulfillmentType>('delivery');
  const [sampleSubtotal, setSampleSubtotal] = useState<string>('150');

  const currentEnabled = restaurant.minimumOrderEnabled ?? true;
  const currentDeliveryMin = restaurant.minimumOrder ?? 0;
  const currentPickupMin = restaurant.pickupMinimumOrder ?? 0;

  const previewEval = evaluateMinimumOrderRequirement({
    restaurant: {
      name: restaurant.name,
      minimumOrderEnabled: enabled,
      minimumOrder: Number(deliveryMinInput) || 0,
      pickupMinimumOrder: Number(pickupMinInput) || 0,
    },
    foodSubtotalBeforeExtras: Number(sampleSubtotal) || 0,
    orderType: sampleOrderType,
  });

  const handleSave = () => {
    const parsedDelivery = Number(deliveryMinInput);
    const parsedPickup = Number(pickupMinInput);
    const config = {
      minimumOrderEnabled: enabled,
      minimumOrder: parsedDelivery,
      pickupMinimumOrder: parsedPickup,
    };
    const err = validateMinimumOrderConfig(config);
    if (err) {
      toast.error(err);
      return;
    }
    const res = updateRestaurantMinimumOrder(restaurant.id, config);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <div className="max-w-xl rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <IndianRupee className="h-5 w-5 text-[#F97316]" /> Minimum Order Value Configuration
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Calculated strictly on food subtotal before discounts, taxes, and delivery charges.
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
            currentEnabled
              ? 'bg-emerald-100 text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {currentEnabled ? 'Requirement Active' : 'Disabled'}
        </span>
      </div>

      {/* Currently configured summary */}
      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-orange-50/60 p-3 text-xs dark:bg-slate-800/60">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-[#F97316]" />
          <div>
            <p className="text-slate-500">Current Delivery Minimum</p>
            <p className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
              {currentEnabled ? formatCurrency(currentDeliveryMin) : 'No Minimum (Disabled)'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-[#16A34A]" />
          <div>
            <p className="text-slate-500">Current Pickup Minimum</p>
            <p className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
              {currentEnabled ? formatCurrency(currentPickupMin) : 'No Minimum (Disabled)'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700">
          <span>Enable Minimum Order Requirement</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#16A34A]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Delivery Minimum Order (₹)
            </label>
            <input
              type="number"
              min={0}
              disabled={!enabled}
              value={deliveryMinInput}
              onChange={(e) => setDeliveryMinInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Pickup Minimum Order (₹)
            </label>
            <input
              type="number"
              min={0}
              disabled={!enabled}
              value={pickupMinInput}
              onChange={(e) => setPickupMinInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        {/* Live Threshold Check Preview */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
              <Info className="h-3.5 w-3.5 text-[#F97316]" /> Customer Minimum Check Preview
            </span>
            <div className="flex items-center gap-2">
              <select
                value={sampleOrderType}
                onChange={(e) => setSampleOrderType(e.target.value as OrderFulfillmentType)}
                aria-label="Preview order type"
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
              </select>
              <input
                type="number"
                min={0}
                value={sampleSubtotal}
                onChange={(e) => setSampleSubtotal(e.target.value)}
                aria-label="Preview food subtotal"
                placeholder="Food subtotal"
                className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
          {previewEval.met ? (
            <p className="mt-2 font-semibold text-[#16A34A]">
              Eligible for checkout — food subtotal ({formatCurrency(previewEval.foodSubtotal)}) meets{' '}
              {previewEval.requiredMinimum > 0
                ? `${formatCurrency(previewEval.requiredMinimum)} minimum`
                : 'no minimum requirement'}
              .
            </p>
          ) : (
            <p className="mt-2 font-semibold text-amber-700 dark:text-amber-300">
              {previewEval.message} Additional needed: {formatCurrency(previewEval.remainingAmount)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#F97316]"
        >
          Save Minimum Order Settings
        </button>
      </div>
    </div>
  );
}
