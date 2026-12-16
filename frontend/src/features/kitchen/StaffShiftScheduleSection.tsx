'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, Clock, Edit3, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';
import { usePlatformStore } from '@/stores/platformStore';
import type { KitchenShift, KitchenShiftType } from '@/types';

const SHIFT_PRESETS: Record<KitchenShiftType, { startTime: string; endTime: string }> = {
  Morning: { startTime: '07:00', endTime: '15:00' },
  Afternoon: { startTime: '14:00', endTime: '22:00' },
  Night: { startTime: '22:00', endTime: '06:00' },
};

function getTodayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getShiftWindowStatus(shift: KitchenShift): 'current' | 'upcoming' | 'completed' {
  const now = Date.now();
  const startMs = new Date(`${shift.shiftDate}T${shift.startTime}:00`).getTime();
  let endMs = new Date(`${shift.shiftDate}T${shift.endTime}:00`).getTime();
  if (shift.shiftType === 'Night' && shift.endTime <= shift.startTime) {
    endMs += 24 * 60 * 60 * 1000;
  }
  if (now >= startMs && now <= endMs) return 'current';
  if (now < startMs) return 'upcoming';
  return 'completed';
}

function ShiftForm({
  initial,
  onClose,
}: {
  initial: KitchenShift | null;
  onClose: () => void;
}) {
  const { kitchenStaff, addKitchenShift, updateKitchenShift } = usePlatformStore();

  const [staffId, setStaffId] = useState(initial?.staffId ?? kitchenStaff[0]?.id ?? '');
  const [shiftDate, setShiftDate] = useState(initial?.shiftDate ?? getTodayDateStr());
  const [shiftType, setShiftType] = useState<KitchenShiftType>(initial?.shiftType ?? 'Morning');
  const [startTime, setStartTime] = useState(initial?.startTime ?? SHIFT_PRESETS.Morning.startTime);
  const [endTime, setEndTime] = useState(initial?.endTime ?? SHIFT_PRESETS.Morning.endTime);
  const [error, setError] = useState<string | null>(null);

  const selectedStaff = kitchenStaff.find((s) => s.id === staffId);

  const handleSubmit = () => {
    const payload: Omit<KitchenShift, 'id'> = {
      staffId,
      staffName: selectedStaff?.name ?? initial?.staffName ?? '',
      shiftDate,
      shiftType,
      startTime,
      endTime,
    };
    const res = initial
      ? updateKitchenShift(initial.id, payload)
      : addKitchenShift(payload);

    if (!res.ok) {
      setError(res.message);
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onClose();
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Kitchen Staff Member</label>
        <select
          value={staffId}
          onChange={(e) => {
            setStaffId(e.target.value);
            setError(null);
          }}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          {kitchenStaff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.role})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Shift Date</label>
          <input
            type="date"
            value={shiftDate}
            onChange={(e) => {
              setShiftDate(e.target.value);
              setError(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Shift Type</label>
          <select
            value={shiftType}
            onChange={(e) => {
              const nextType = e.target.value as KitchenShiftType;
              setShiftType(nextType);
              if (!initial) {
                setStartTime(SHIFT_PRESETS[nextType].startTime);
                setEndTime(SHIFT_PRESETS[nextType].endTime);
              }
              setError(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Night">Night</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Start Time</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value);
              setError(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">End Time</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => {
              setEndTime(e.target.value);
              setError(null);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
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
          {initial ? 'Update Shift' : 'Create Shift'}
        </button>
      </div>
    </div>
  );
}

export function StaffShiftScheduleSection() {
  const { kitchenStaff, kitchenShifts = [], deleteKitchenShift } = usePlatformStore();

  const [isKitchenManagerMode, setIsKitchenManagerMode] = useState(true);
  const [staffFilter, setStaffFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<KitchenShift | null>(null);

  const sortedShifts = useMemo(() => {
    return [...kitchenShifts].sort((a, b) => {
      const d = a.shiftDate.localeCompare(b.shiftDate);
      return d !== 0 ? d : a.startTime.localeCompare(b.startTime);
    });
  }, [kitchenShifts]);

  const filteredShifts = useMemo(() => {
    return sortedShifts.filter((s) => {
      if (staffFilter !== 'all' && s.staffId !== staffFilter) return false;
      if (dateFilter && s.shiftDate !== dateFilter) return false;
      return true;
    });
  }, [sortedShifts, staffFilter, dateFilter]);

  const currentShifts = sortedShifts.filter((s) => getShiftWindowStatus(s) === 'current');
  const upcomingShifts = sortedShifts.filter((s) => getShiftWindowStatus(s) === 'upcoming');

  const formatDayLabel = (isoDate: string) => {
    const dt = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return isoDate;
    return dt.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  };

  return (
    <div className="space-y-6">
      {/* Header & Manager Role Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-heading text-lg font-bold">Staff Shift Schedule</h2>
          <p className="text-xs text-slate-500">
            Weekly Morning, Afternoon & Night kitchen roster with overlap validation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-[#16A34A] dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Kitchen Manager Mode</span>
            <input
              type="checkbox"
              checked={isKitchenManagerMode}
              onChange={(e) => setIsKitchenManagerMode(e.target.checked)}
              className="accent-[#16A34A]"
            />
          </label>
          <button
            type="button"
            disabled={!isKitchenManagerMode}
            onClick={() => {
              setEditingShift(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-4 w-4" /> Add Shift
          </button>
        </div>
      </div>

      {/* Current & Upcoming Shifts */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-[#16A34A]">
            <Clock className="h-4 w-4" /> Current Active Shifts ({currentShifts.length})
          </h3>
          {currentShifts.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No shift currently in progress right now.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {currentShifts.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs shadow-2xs dark:bg-slate-900">
                  <span className="font-bold">{s.staffName}</span>
                  <span className="text-slate-500">{s.shiftType} • {s.startTime}–{s.endTime}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-[#F97316]">
            <CalendarDays className="h-4 w-4" /> Upcoming Shifts ({upcomingShifts.length})
          </h3>
          {upcomingShifts.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No upcoming shifts scheduled yet.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {upcomingShifts.slice(0, 3).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs shadow-2xs dark:bg-slate-800">
                  <span className="font-bold">{s.staffName}</span>
                  <span className="text-slate-500">{formatDayLabel(s.shiftDate)} • {s.shiftType} ({s.startTime}–{s.endTime})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Weekly Table */}
      <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-base font-bold">Weekly Shift Table</h3>
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              aria-label="Filter by staff"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Staff ({kitchenStaff.length})</option>
              {kitchenStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-800"
            />
            {(staffFilter !== 'all' || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setStaffFilter('all');
                  setDateFilter('');
                }}
                className="font-bold text-[#F97316] hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredShifts.length === 0 ? (
          <EmptyState title="No shifts match your filters" description="Adjust staff or date filters or add a new shift." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800">
                  <th className="px-3 py-3">Staff Member</th>
                  <th className="px-3 py-3">Day & Date</th>
                  <th className="px-3 py-3">Shift Type</th>
                  <th className="px-3 py-3">Timings</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredShifts.map((shift) => {
                  const winStatus = getShiftWindowStatus(shift);
                  return (
                    <tr key={shift.id} className="hover:bg-orange-50/40 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{shift.staffName}</td>
                      <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {formatDayLabel(shift.shiftDate)} ({shift.shiftDate})
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          status={
                            shift.shiftType === 'Morning'
                              ? 'pending'
                              : shift.shiftType === 'Afternoon'
                              ? 'high'
                              : 'ready'
                          }
                          label={shift.shiftType}
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-xs font-semibold">
                        {shift.startTime} – {shift.endTime}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          status={winStatus === 'current' ? 'active' : winStatus === 'upcoming' ? 'assigned' : 'completed'}
                          label={winStatus === 'current' ? 'Current' : winStatus === 'upcoming' ? 'Upcoming' : 'Completed'}
                        />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={!isKitchenManagerMode}
                            onClick={() => {
                              setEditingShift(shift);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit shift for ${shift.staffName}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!isKitchenManagerMode}
                            onClick={() => {
                              deleteKitchenShift(shift.id);
                              toast.success(`Deleted ${shift.shiftType} shift for ${shift.staffName}.`);
                            }}
                            aria-label={`Delete shift for ${shift.staffName}`}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingShift ? `Edit Shift — ${editingShift.staffName}` : 'Schedule Kitchen Shift'}
        subtitle="Validates shift timings and prevents overlapping shifts for the same employee."
        maxWidth="md"
      >
        <ShiftForm key={editingShift?.id ?? 'new-shift'} initial={editingShift} onClose={() => setModalOpen(false)} />
      </Modal>
    </div>
  );
}
