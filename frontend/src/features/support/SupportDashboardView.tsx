'use client';

import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Headphones,
  HelpCircle,
  Inbox,
  MessageSquare,
  Send,
  Settings,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { KPICard, EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrdersBarChart } from '@/components/charts/Charts';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import type { FAQItem, TicketStatus } from '@/types';
import { exportToCSV, formatDateTime } from '@/utils';

const SUPPORT_METRICS = [
  { label: 'Mon', orders: 24 },
  { label: 'Tue', orders: 19 },
  { label: 'Wed', orders: 28 },
  { label: 'Thu', orders: 22 },
  { label: 'Fri', orders: 31 },
  { label: 'Sat', orders: 36 },
];

export function SupportDashboardView() {
  const { user } = useAuthStore();
  const {
    supportTickets,
    faqs,
    updateTicketStatus,
    escalateTicket,
    assignTicket,
    addTicketMessage,
    addFAQ,
    toggleFAQPublished,
  } = usePlatformStore();

  const [activeTab, setActiveTab] = useState('tickets');
  const [ticketFilter, setTicketFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(supportTickets[0]?.id ?? '');
  const [chatInput, setChatInput] = useState('');
  const [showResolutionBox, setShowResolutionBox] = useState(false);
  const [resolutionNotesInput, setResolutionNotesInput] = useState('');
  const [showEscalateBox, setShowEscalateBox] = useState(false);
  const [escalationReason, setEscalationReason] = useState('');
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [newFaq, setNewFaq] = useState({ category: 'Orders' as FAQItem['category'], question: '', answer: '' });

  const openTickets = supportTickets.filter((t) => t.status === 'open');
  const assignedTickets = supportTickets.filter((t) => t.status === 'in_progress' || t.status === 'waiting_customer');
  const resolvedTickets = supportTickets.filter((t) => t.status === 'resolved' || t.status === 'closed');

  const visibleTickets = supportTickets.filter((t) => {
    if (ticketFilter === 'open') return t.status === 'open';
    if (ticketFilter === 'in_progress') return t.status === 'in_progress';
    if (ticketFilter === 'resolved') return t.status === 'resolved' || t.status === 'closed';
    return true;
  });

  const activeTicket = supportTickets.find((t) => t.id === selectedTicketId) ?? supportTickets[0];

  const navItems: SidebarNavItem[] = [
    { id: 'tickets', label: 'Tickets & Live Chat', icon: <Inbox className="h-4 w-4" />, badge: openTickets.length },
    { id: 'faqs', label: 'FAQ Management', icon: <HelpCircle className="h-4 w-4" /> },
    { id: 'performance', label: 'Support Metrics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'settings', label: 'Helpdesk Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const sendReply = () => {
    if (!activeTicket || !chatInput.trim()) return;
    addTicketMessage(activeTicket.id, {
      userId: user?.id ?? 'user-support-1',
      userName: user?.name ?? 'Meera Joshi',
      userRole: 'support',
      message: chatInput.trim(),
    });
    setChatInput('');
    toast.success('Reply sent to customer!');
  };

  return (
    <DashboardLayout
      requiredRole="support"
      title="Customer Care & Resolution Desk"
      subtitle="Triage complaints, cancellation & refund escalations, live chat, and public FAQs."
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerActions={
        <button
          type="button"
          disabled={supportTickets.length === 0}
          onClick={() => {
            exportToCSV(
              'support-tickets-report.csv',
              supportTickets.map((t) => ({
                ticketId: t.ticketNumber,
                subject: t.subject,
                priority: t.priority,
                status: t.status,
                assignedAgent: t.assignedTo ?? 'Unassigned',
                createdAt: t.createdAt,
                resolvedAt: t.resolvedAt ?? '',
                customerRating: t.customerRating ?? '',
              }))
            );
            toast.success('Exported support tickets CSV!');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#F97316] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard title="Open Tickets" value={openTickets.length} subtitle="Needs first response" icon={<Inbox className="h-5 w-5" />} accent="orange" />
        <KPICard title="Assigned / Active" value={assignedTickets.length} subtitle="In progress" icon={<UserCheck className="h-5 w-5" />} accent="gold" />
        <KPICard title="Resolved" value={resolvedTickets.length} subtitle="Avg CSAT 4.9/5" icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
        <KPICard title="First Response SLA" value="3m 40s" subtitle="Target < 5 mins" icon={<Headphones className="h-5 w-5" />} accent="navy" />
      </div>

      {activeTab === 'tickets' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Ticket Queue */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex flex-wrap gap-2">
              {(['all', 'open', 'in_progress', 'resolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTicketFilter(f)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                    ticketFilter === f ? 'bg-[#F97316] text-white' : 'bg-white border border-orange-100 dark:bg-slate-900 dark:border-slate-800'
                  }`}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>

            {visibleTickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTicketId(t.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  activeTicket?.id === t.id
                    ? 'border-[#F97316] bg-orange-50/70 dark:bg-orange-500/10'
                    : 'border-orange-100 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#F97316]">{t.ticketNumber}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <h3 className="mt-1.5 font-heading text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t.customerName} • {t.type.replaceAll('_', ' ')}
                </p>
              </button>
            ))}
          </div>

          {/* Chat & Ticket Controls */}
          <div className="lg:col-span-7">
            {activeTicket && (
              <div className="flex h-full flex-col justify-between rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-lg font-bold">{activeTicket.subject}</h2>
                        {activeTicket.isEscalated && (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-500/15">
                            Escalated
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {activeTicket.customerName} ({activeTicket.customerEmail}) • {formatDateTime(activeTicket.createdAt)}
                      </p>
                      {activeTicket.resolution && (
                        <p className="mt-1 text-xs font-medium text-[#16A34A]">
                          Resolution: {activeTicket.resolution}
                          {activeTicket.resolvedAt ? ` • ${formatDateTime(activeTicket.resolvedAt)}` : ''}
                        </p>
                      )}
                      {activeTicket.isEscalated && activeTicket.escalationReason && (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          Escalation Reason: {activeTicket.escalationReason}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!activeTicket.isEscalated && activeTicket.status !== 'resolved' && activeTicket.status !== 'closed' && (
                        <button
                          type="button"
                          onClick={() => setShowEscalateBox((prev) => !prev)}
                          className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30"
                        >
                          Escalate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          assignTicket(activeTicket.id, user?.name ?? 'Meera Joshi');
                          toast.info('Ticket assigned to you');
                        }}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                      >
                        Assign to Me
                      </button>
                      <select
                        value={activeTicket.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as TicketStatus;
                          if (nextStatus === 'resolved' && !activeTicket.resolution) {
                            setShowResolutionBox(true);
                            return;
                          }
                          updateTicketStatus(activeTicket.id, nextStatus);
                          toast.success(`Ticket status updated to ${nextStatus}`);
                        }}
                        aria-label="Ticket status"
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="waiting_customer">Waiting Customer</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  {/* Simulated Chat Thread */}
                  {showResolutionBox && !activeTicket.resolution && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                      <input
                        type="text"
                        value={resolutionNotesInput}
                        onChange={(e) => setResolutionNotesInput(e.target.value)}
                        placeholder="Enter resolution notes..."
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#16A34A] dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = resolutionNotesInput.trim();
                          if (!trimmed) {
                            toast.error('Resolution notes are required.');
                            return;
                          }
                          updateTicketStatus(activeTicket.id, 'resolved', trimmed);
                          toast.success('Ticket resolved with notes.');
                          setResolutionNotesInput('');
                          setShowResolutionBox(false);
                        }}
                        className="rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#15803D]"
                      >
                        Save & Resolve
                      </button>
                    </div>
                  )}
                  {showEscalateBox && !activeTicket.isEscalated && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-500/30 dark:bg-rose-500/10">
                      <input
                        type="text"
                        value={escalationReason}
                        onChange={(e) => setEscalationReason(e.target.value)}
                        placeholder="Enter escalation reason..."
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = escalateTicket(activeTicket.id, escalationReason);
                          if (res.ok) {
                            toast.success(res.message);
                            setEscalationReason('');
                            setShowEscalateBox(false);
                          } else {
                            toast.error(res.message);
                          }
                        }}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        Confirm Escalation
                      </button>
                    </div>
                  )}
                  <div className="my-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                    {activeTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-2xl p-3.5 text-xs ${
                          m.userRole === 'support'
                            ? 'ml-8 bg-orange-50 text-slate-800 dark:bg-orange-500/15 dark:text-slate-100'
                            : 'mr-8 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between font-bold">
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3 text-[#F97316]" /> {m.userName}
                          </span>
                          <span className="text-[10px] font-normal text-slate-400">{formatDateTime(m.createdAt)}</span>
                        </div>
                        <p className="text-sm">{m.message}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendReply()}
                    placeholder="Type simulated chat reply to customer..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={sendReply}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <Send className="h-4 w-4" /> Send
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-orange-100 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <select
              value={newFaq.category}
              onChange={(e) => setNewFaq({ ...newFaq, category: e.target.value as FAQItem['category'] })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Orders</option>
              <option>Payments</option>
              <option>Delivery</option>
              <option>Restaurants</option>
            </select>
            <input
              placeholder="FAQ Question"
              value={newFaq.question}
              onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              placeholder="FAQ Answer"
              value={newFaq.answer}
              onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                if (!newFaq.question || !newFaq.answer) return;
                addFAQ({ ...newFaq, isPublished: true });
                setNewFaq({ category: 'Orders', question: '', answer: '' });
                toast.success('FAQ published!');
              }}
              className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
            >
              + Add FAQ
            </button>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <input
              type="search"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              placeholder="Search FAQs by question or answer..."
              aria-label="Search FAQs"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="space-y-3">
            {(() => {
              const q = faqSearch.trim().toLowerCase();
              const filteredFaqs = q
                ? faqs.filter(
                    (f) =>
                      f.question.toLowerCase().includes(q) ||
                      f.answer.toLowerCase().includes(q)
                  )
                : faqs;
              if (filteredFaqs.length === 0) {
                return (
                  <EmptyState
                    title="No matching FAQs"
                    description="Try a different keyword or clear your search."
                  />
                );
              }
              return filteredFaqs.map((f) => {
                const isOpen = openFaqId === f.id;
                return (
                  <div key={f.id} className="rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : f.id)}
                        aria-expanded={isOpen}
                        className="flex-1 text-left"
                      >
                        <span className="text-xs font-bold text-[#F97316]">{f.category}</span>
                        <h3 className="mt-1 font-heading text-sm font-bold">{f.question}</h3>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFAQPublished(f.id)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold text-white ${f.isPublished ? 'bg-[#16A34A]' : 'bg-slate-500'}`}
                      >
                        {f.isPublished ? 'Published' : 'Hidden'}
                      </button>
                    </div>
                    {isOpen && (
                      <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {f.answer}
                      </p>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="rounded-2xl border border-orange-100 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 font-heading text-base font-bold">Tickets Resolved This Week</h2>
          <OrdersBarChart data={SUPPORT_METRICS} color="#16A34A" height={280} />
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-lg rounded-2xl border border-orange-100 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold">Helpdesk Escalation Rules</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Urgent tickets (missing items, payment captures without order confirmation) auto-route to senior agents within 2 minutes.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
