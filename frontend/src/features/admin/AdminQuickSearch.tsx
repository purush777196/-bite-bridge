'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bike, Search, ShoppingBag, Store, Users, X } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { DeliveryPartner, Order, Restaurant, User } from '@/types';

interface AdminQuickSearchProps {
  orders: Order[];
  users: User[];
  restaurants: Restaurant[];
  deliveryPartners: DeliveryPartner[];
  onNavigateTab: (tabId: string) => void;
}

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'Order' | 'Customer' | 'Restaurant' | 'Delivery Partner';
  status: string;
  targetTab: string;
}

export function AdminQuickSearch({
  orders,
  users,
  restaurants,
  deliveryPartners,
  onNavigateTab,
}: AdminQuickSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const items: SearchResultItem[] = [];

    for (const o of orders) {
      if (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.restaurantName.toLowerCase().includes(q)
      ) {
        items.push({
          id: `order-${o.id}`,
          title: o.orderNumber,
          subtitle: `${o.customerName} • ${o.restaurantName}`,
          type: 'Order',
          status: o.status,
          targetTab: 'orders',
        });
      }
    }

    for (const u of users) {
      if (u.role === 'customer' && (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))) {
        items.push({
          id: `user-${u.id}`,
          title: u.name,
          subtitle: u.email,
          type: 'Customer',
          status: u.accountStatus ?? (u.isActive ? 'active' : 'suspended'),
          targetTab: 'customers',
        });
      }
    }

    for (const r of restaurants) {
      if (r.name.toLowerCase().includes(q) || r.address.city.toLowerCase().includes(q)) {
        items.push({
          id: `rest-${r.id}`,
          title: r.name,
          subtitle: `${r.address.city} • ${r.cuisine.join(', ')}`,
          type: 'Restaurant',
          status: r.isVerified ? 'approved' : 'pending',
          targetTab: 'restaurants',
        });
      }
    }

    for (const p of deliveryPartners) {
      const pUser = users.find((u) => u.id === p.userId);
      const name = pUser?.name ?? p.id;
      if (name.toLowerCase().includes(q) || p.vehicleNumber.toLowerCase().includes(q)) {
        items.push({
          id: `partner-${p.id}`,
          title: name,
          subtitle: `${p.vehicleType} • ${p.vehicleNumber}`,
          type: 'Delivery Partner',
          status: p.isVerified ? 'approved' : 'pending',
          targetTab: 'partners',
        });
      }
    }

    return items.slice(0, 12);
  }, [query, orders, users, restaurants, deliveryPartners]);

  const getTypeIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'Order':
        return <ShoppingBag className="h-4 w-4 text-[#F97316]" />;
      case 'Customer':
        return <Users className="h-4 w-4 text-sky-600" />;
      case 'Restaurant':
        return <Store className="h-4 w-4 text-emerald-600" />;
      case 'Delivery Partner':
        return <Bike className="h-4 w-4 text-amber-600" />;
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin quick search"
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-xs transition hover:border-[#F97316] hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        <Search className="h-3.5 w-3.5 text-[#F97316]" />
        <span>Quick Search</span>
        <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 sm:inline dark:bg-slate-800">
          Ctrl+K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-20 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Quick Search"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 shrink-0 text-[#F97316]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search orders, customers, restaurants, riders..."
                aria-label="Search platform records"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close quick search"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {!query.trim() ? (
                <p className="px-3 py-8 text-center text-xs text-slate-500">
                  Type an order number, customer name, restaurant, or rider vehicle number.
                </p>
              ) : results.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    No matching records found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try searching with a different order ID, name, or city.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigateTab(item.targetTab);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-orange-50/70 dark:hover:bg-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                          {getTypeIcon(item.type)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {item.type} • {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={item.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
