'use client';

import { useMemo, useState } from 'react';
import { CalendarOff, Edit3, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';
import type { Restaurant, RestaurantHoliday } from '@/types';
import { generateId } from '@/utils';

export function getTodayISODate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getActiveHoliday(holidays: RestaurantHoliday[] = [], today = getTodayISODate()): RestaurantHoliday | undefined {
  return holidays.find((h) => h.startDate <= today && today <= h.endDate);
}

function HolidayForm({
  initial,
  existingHolidays,
  onSave,
  onClose,
}: {
  initial: RestaurantHoliday | null;
  existingHolidays: RestaurantHoliday[];
  onSave: (holiday: RestaurantHoliday) => void;
  onClose: () => void;
}) {
  const today = getTodayISODate();
  const [name, setName] = useState(initial?.name ?? '');
  const [isMultiDay, setIsMultiDay] = useState(
    initial ? initial.startDate !== initial.endDate : false
  );
  const [startDate, setStartDate] = useState(initial?.startDate ?? today);
  const [endDate, setEndDate] = useState(initial?.endDate ?? today);
  const [reason, setReason] = useState(initial?.reason ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const trimmedReason = reason.trim();
    const effectiveEnd = isMultiDay ? endDate : startDate;

    if (!trimmedName) {
      setError('Holiday name is required.');
      return;
    }
    if (!startDate || !effectiveEnd) {
      setError('Please select valid start and end dates.');
      return;
    }
    if (effectiveEnd < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    if (!trimmedReason) {
      setError('Please enter a closure reason.');
      return;
    }

    const overlap = existingHolidays.find(
      (h) => h.id !== initial?.id && startDate <= h.endDate && effectiveEnd >= h.startDate
    );
    if (overlap) {
      const msg = `Dates overlap with existing holiday "${overlap.name}" (${overlap.startDate} to ${overlap.endDate}).`;
      setError(msg);
      toast.error(msg);
      return;
    }

    onSave({
      id: initial?.id ?? generateId('hol-'),
      name: trimmedName,
      startDate,
      endDate: effectiveEnd,
      reason: trimmedReason,
    });
    onClose();
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Holiday Name</label>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          placeholder="e.g. Diwali Break, Kitchen Deep Clean"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setIsMultiDay(false);
            setEndDate(startDate);
            setError(null);
          }}
          className={`rounded-xl border py-2 text-xs font-bold transition ${
            !isMultiDay
              ? 'border-[#F97316] bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
          }`}
        >
          Single-Day Closure
        </button>
        <button
          type="button"
          onClick={() => {
            setIsMultiDay(true);
            setError(null);
          }}
          className={`rounded-xl border py-2 text-xs font-bold transition ${
            isMultiDay
              ? 'border-[#F97316] bg-orange-50 text-[#F97316] dark:bg-orange-500/15'
              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
          }`}
        >
          Multi-Day Closure
        </button>
      </div>

      <div className={`grid gap-3 ${isMultiDay ? 'sm:grid-cols-2' : ''}`}>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
            {isMultiDay ? 'Start Date' : 'Closure Date'}
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (!isMultiDay) setEndDate(e.target.value);
              setError(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        {isMultiDay && (
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setError(null);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Reason</label>
        <textarea
          rows={2}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
          placeholder="e.g. Festival celebration with staff"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#F97316] dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
        >
          {initial ? 'Update Holiday' : 'Schedule Holiday'}
        </button>
      </div>
    </div>
  );
}

export function HolidayManagementSection({
  restaurant,
  onSaveHolidays,
}: {
  restaurant: Restaurant;
  onSaveHolidays: (holidays: RestaurantHoliday[]) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<RestaurantHoliday | null>(null);

  const today = getTodayISODate();
  const holidays = useMemo(() => restaurant.holidays ?? [], [restaurant.holidays]);
  const activeHoliday = getActiveHoliday(holidays, today);

  const upcomingAndActive = useMemo(
    () => [...holidays].filter((h) => h.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [holidays, today]
  );
  const completedHolidays = useMemo(
    () => [...holidays].filter((h) => h.endDate < today).sort((a, b) => b.endDate.localeCompare(a.endDate)),
    [holidays, today]
  );

  const handleSave = (holiday: RestaurantHoliday) => {
    const exists = holidays.some((h) => h.id === holiday.id);
    const next = exists
      ? holidays.map((h) => (h.id === holiday.id ? holiday : h))
      : [...holidays, holiday];
    onSaveHolidays(next);
    toast.success(exists ? `Updated holiday "${holiday.name}"!` : `Scheduled holiday "${holiday.name}"!`);
  };

  const handleDelete = (holiday: RestaurantHoliday) => {
    onSaveHolidays(holidays.filter((h) => h.id !== holiday.id));
    toast.success(`Removed holiday "${holiday.name}".`);
  };

  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold">Holiday Management</h2>
          <p className="text-xs text-slate-500">Schedule single-day or multi-day restaurant closures.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingHoliday(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
        >
          <Plus className="h-4 w-4" /> Add Holiday
        </button>
      </div>

      {activeHoliday && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-xs dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-start gap-2.5 text-rose-900 dark:text-rose-200">
            <CalendarOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Temporarily Closed — {activeHoliday.name}</p>
              <p className="text-rose-700 dark:text-rose-300">
                {activeHoliday.startDate === activeHoliday.endDate
                  ? activeHoliday.startDate
                  : `${activeHoliday.startDate} to ${activeHoliday.endDate}`}{' '}
                • {activeHoliday.reason}
              </p>
            </div>
          </div>
          <StatusBadge status="cancelled" label="Temporarily Closed" />
        </div>
      )}

      {holidays.length === 0 ? (
        <EmptyState
          title="No holidays scheduled"
          description="Add upcoming festival or maintenance closures so customers see accurate availability."
        />
      ) : (
        <div className="space-y-5">
          {upcomingAndActive.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Active & Upcoming Holidays ({upcomingAndActive.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {upcomingAndActive.map((h) => {
                  const isActiveNow = h.startDate <= today && today <= h.endDate;
                  return (
                    <div
                      key={h.id}
                      className={`rounded-xl border p-4 ${
                        isActiveNow
                          ? 'border-rose-200 bg-rose-50/40 dark:border-rose-900/40 dark:bg-rose-950/20'
                          : 'border-orange-100 bg-orange-50/30 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-heading text-sm font-bold">{h.name}</h4>
                            <StatusBadge
                              status={isActiveNow ? 'cancelled' : 'pending'}
                              label={isActiveNow ? 'Temporarily Closed' : 'Upcoming'}
                            />
                          </div>
                          <p className="mt-1 text-xs font-medium text-[#F97316]">
                            {h.startDate === h.endDate
                              ? `Single Day: ${h.startDate}`
                              : `${h.startDate} → ${h.endDate}`}
                          </p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{h.reason}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHoliday(h);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${h.name}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(h)}
                            aria-label={`Delete ${h.name}`}
                            className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 dark:bg-slate-900"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {completedHolidays.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Completed Holidays ({completedHolidays.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {completedHolidays.map((h) => (
                  <div key={h.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-heading text-sm font-bold text-slate-700 dark:text-slate-200">{h.name}</h4>
                        <StatusBadge status="completed" label="Completed" />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {h.startDate === h.endDate ? h.startDate : `${h.startDate} → ${h.endDate}`} • {h.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(h)}
                      aria-label={`Delete ${h.name}`}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHoliday ? `Edit Holiday — ${editingHoliday.name}` : 'Add Restaurant Holiday'}
        subtitle="Dates are validated to prevent overlapping closures."
        maxWidth="md"
      >
        <HolidayForm
          key={editingHoliday?.id ?? 'new-holiday'}
          initial={editingHoliday}
          existingHolidays={holidays}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
