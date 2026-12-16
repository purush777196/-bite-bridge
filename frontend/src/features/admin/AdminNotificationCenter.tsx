'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { DeliveryPartner, Order, Restaurant, SupportTicket } from '@/types';
import { formatDateTime } from '@/utils';

interface AdminNotificationCenterProps {
  restaurants: Restaurant[];
  deliveryPartners: DeliveryPartner[];
  orders: Order[];
  supportTickets: SupportTicket[];
  onNavigateTab: (tabId: string) => void;
}

interface AdminNotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'Approvals' | 'Orders' | 'Complaints';
  timestamp: string;
  targetTab: string;
}

const READ_IDS_KEY = 'bitebridge_admin_read_notifications';

export function AdminNotificationCenter({
  restaurants,
  deliveryPartners,
  orders,
  supportTickets,
  onNavigateTab,
}: AdminNotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [readIds, setReadIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(READ_IDS_KEY);
      if (raw) setReadIds(JSON.parse(raw));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistReadIds = (next: string[]) => {
    setReadIds(next);
    try {
      localStorage.setItem(READ_IDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const items = useMemo<AdminNotificationItem[]>(() => {
    const list: AdminNotificationItem[] = [];

    for (const r of restaurants.filter((x) => !x.isVerified).slice(0, 3)) {
      list.push({
        id: `notif-rest-${r.id}`,
        title: 'Pending Restaurant Approval',
        description: `${r.name} (${r.address.city}) is awaiting KYC verification.`,
        category: 'Approvals',
        timestamp: r.createdAt,
        targetTab: 'restaurants',
      });
    }

    for (const p of deliveryPartners.filter((x) => !x.isVerified).slice(0, 3)) {
      list.push({
        id: `notif-partner-${p.id}`,
        title: 'Pending Rider Verification',
        description: `Delivery partner ${p.vehicleNumber} has documents pending review.`,
        category: 'Approvals',
        timestamp: p.createdAt,
        targetTab: 'partners',
      });
    }

    for (const o of orders.filter((x) => x.status === 'pending' || x.paymentStatus === 'failed').slice(0, 3)) {
      list.push({
        id: `notif-order-${o.id}`,
        title: o.paymentStatus === 'failed' ? 'Order Payment Failed' : 'Pending Order Attention',
        description: `${o.orderNumber} for ${o.customerName} (${o.restaurantName}).`,
        category: 'Orders',
        timestamp: o.createdAt,
        targetTab: 'orders',
      });
    }

    for (const t of supportTickets.filter((x) => x.status === 'open').slice(0, 3)) {
      list.push({
        id: `notif-ticket-${t.id}`,
        title: 'New Customer Complaint',
        description: `${t.ticketNumber}: ${t.subject}`,
        category: 'Complaints',
        timestamp: t.createdAt,
        targetTab: 'complaints',
      });
    }

    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [restaurants, deliveryPartners, orders, supportTickets]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = items.filter((i) => !readSet.has(i.id)).length;
  const visibleItems = filter === 'unread' ? items.filter((i) => !readSet.has(i.id)) : items;

  const markRead = (id: string) => {
    if (!readSet.has(id)) {
      persistReadIds([...readIds, id]);
    }
  };

  const markAllRead = () => {
    persistReadIds(items.map((i) => i.id));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open admin notifications"
        aria-expanded={open}
        className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-xs transition hover:border-[#F97316] hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl sm:w-96 dark:border-slate-800 dark:bg-slate-900"
          role="dialog"
          aria-label="Admin Notification Center"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <h3 className="font-heading text-sm font-bold">Notifications</h3>
              <p className="text-[11px] text-slate-500">Simulated platform alerts</p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F97316] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex gap-2 border-b border-slate-100 px-4 py-2 text-xs dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-2.5 py-1 font-semibold ${
                filter === 'all' ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-lg px-2.5 py-1 font-semibold ${
                filter === 'unread' ? 'bg-[#F97316] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {visibleItems.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                {filter === 'unread' ? 'No unread notifications.' : 'No notifications available.'}
              </p>
            ) : (
              visibleItems.map((item) => {
                const isRead = readSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 text-xs transition hover:bg-orange-50/40 dark:hover:bg-slate-800/50 ${
                      isRead ? 'opacity-70' : 'bg-orange-50/20 dark:bg-slate-800/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        markRead(item.id);
                        onNavigateTab(item.targetTab);
                        setOpen(false);
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{item.title}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.category}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">{item.description}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(item.timestamp)}</p>
                    </button>
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(item.id)}
                        className="mt-1.5 text-[11px] font-semibold text-[#F97316] hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
