'use client';

import { useState } from 'react';
import { CalendarClock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import type { AvailabilitySchedule, FoodItem, Weekday } from '@/types';

export const ALL_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WORK_WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKEND_DAYS: Weekday[] = ['Sat', 'Sun'];

export function formatAvailabilitySchedule(schedule?: AvailabilitySchedule): string {
  if (!schedule) return 'No schedule (Always on when In Stock)';
  if (schedule.alwaysAvailable) return 'Always Available (24/7)';
  const dayText =
    schedule.days.length === 7
      ? 'Every day'
      : schedule.days.join(', ');
  return `${dayText} • ${schedule.startTime} – ${schedule.endTime}`;
}

export function validateAvailabilitySchedule(schedule: AvailabilitySchedule): string | null {
  if (schedule.alwaysAvailable) return null;
  if (!schedule.days || schedule.days.length === 0) {
    return 'Select at least one available weekday.';
  }
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!timePattern.test(schedule.startTime) || !timePattern.test(schedule.endTime)) {
    return 'Enter valid start and end times (HH:mm).';
  }
  if (schedule.startTime >= schedule.endTime) {
    return 'End time must be later than start time.';
  }
  return null;
}

function MenuScheduleForm({
  item,
  onSave,
  onRemove,
  onClose,
}: {
  item: FoodItem;
  onSave: (schedule: AvailabilitySchedule) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const existing = item.availabilitySchedule;
  const [alwaysAvailable, setAlwaysAvailable] = useState<boolean>(existing?.alwaysAvailable ?? false);
  const [days, setDays] = useState<Weekday[]>(existing?.days ?? [...WORK_WEEKDAYS]);
  const [startTime, setStartTime] = useState<string>(existing?.startTime ?? '11:00');
  const [endTime, setEndTime] = useState<string>(existing?.endTime ?? '22:30');
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: Weekday) => {
    setError(null);
    setDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : ALL_WEEKDAYS.filter((d) => d === day || prev.includes(d))
    );
  };

  const handleSave = () => {
    const candidate: AvailabilitySchedule = {
      alwaysAvailable,
      days: alwaysAvailable ? [...ALL_WEEKDAYS] : days,
      startTime,
      endTime,
    };
    const validationError = validateAvailabilitySchedule(candidate);
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }
    onSave(candidate);
    onClose();
  };

  return (
    <div className="space-y-5">
      {/* Always Available Toggle */}
      <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
        <div>
          <p className="font-heading text-sm font-bold text-slate-900 dark:text-white">Always Available</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Keep this dish orderable every day during restaurant hours.
          </p>
        </div>
        <input
          type="checkbox"
          checked={alwaysAvailable}
          onChange={(e) => {
            setAlwaysAvailable(e.target.checked);
            setError(null);
          }}
          className="h-4 w-4 accent-[#16A34A]"
        />
      </label>

      {!alwaysAvailable && (
        <>
          {/* Weekdays Selection */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Available Weekdays
              </label>
              <div className="flex gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setDays([...ALL_WEEKDAYS]);
                    setError(null);
                  }}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700 hover:bg-orange-100 hover:text-[#F97316] dark:bg-slate-800 dark:text-slate-300"
                >
                  All Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDays([...WORK_WEEKDAYS]);
                    setError(null);
                  }}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700 hover:bg-orange-100 hover:text-[#F97316] dark:bg-slate-800 dark:text-slate-300"
                >
                  Mon–Fri
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDays([...WEEKEND_DAYS]);
                    setError(null);
                  }}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700 hover:bg-orange-100 hover:text-[#F97316] dark:bg-slate-800 dark:text-slate-300"
                >
                  Weekends
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {ALL_WEEKDAYS.map((day) => {
                const selected = days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={selected}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      selected
                        ? 'border-[#F97316] bg-[#F97316] text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        {existing ? (
          <button
            type="button"
            onClick={() => {
              onRemove();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove Schedule
          </button>
        ) : (
          <span />
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#EA580C]"
          >
            <CalendarClock className="h-3.5 w-3.5" /> Save Schedule
          </button>
        </div>
      </div>
    </div>
  );
}

export function MenuScheduleModal({
  item,
  open,
  onClose,
  onSave,
  onRemove,
}: {
  item: FoodItem | null;
  open: boolean;
  onClose: () => void;
  onSave: (itemId: string, schedule: AvailabilitySchedule) => void;
  onRemove: (itemId: string) => void;
}) {
  if (!item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Availability Schedule — ${item.name}`}
      subtitle="Configure the days and time window when customers can order this dish."
      maxWidth="md"
    >
      <MenuScheduleForm
        key={`${item.id}-${item.updatedAt}`}
        item={item}
        onSave={(schedule) => onSave(item.id, schedule)}
        onRemove={() => onRemove(item.id)}
        onClose={onClose}
      />
    </Modal>
  );
}
