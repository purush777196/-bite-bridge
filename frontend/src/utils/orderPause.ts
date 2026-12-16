import type {
  OpeningHours,
  Order,
  PauseDurationMinutes,
  PauseReason,
  Restaurant,
  RestaurantOrderPause,
} from '@/types';
import { evaluateDailyOrderCapacity } from '@/utils/dailyOrderCapacity';

export const PAUSE_DURATIONS: readonly Exclude<PauseDurationMinutes, null>[] = [15, 30, 60, 120];
export const PAUSE_REASONS: readonly PauseReason[] = [
  'Kitchen Overload',
  'Staff Shortage',
  'Ingredient Shortage',
  'Other',
];

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface OrderPauseInput {
  durationMinutes: PauseDurationMinutes;
  reason: PauseReason;
  customNote?: string;
}

export interface OrderPauseEvaluation {
  isPaused: boolean;
  expired: boolean;
  reason: PauseReason | null;
  customNote?: string;
  expiresAt: string | null;
  remainingMs: number;
  countdownLabel: string;
  statusLabel: 'Temporarily Paused' | 'Accepting Orders';
}

export function validatePauseInput(input: OrderPauseInput): string | null {
  if (input.durationMinutes !== null && !PAUSE_DURATIONS.includes(input.durationMinutes)) {
    return 'Pause duration must be 15, 30, 60, or 120 minutes, or manual resume.';
  }
  if (!PAUSE_REASONS.includes(input.reason)) {
    return 'Select a valid pause reason.';
  }
  return null;
}

export function buildOrderPauseRecord(
  input: OrderPauseInput,
  now: Date = new Date()
): RestaurantOrderPause {
  const pausedAt = now.toISOString();
  const expiresAt =
    input.durationMinutes !== null
      ? new Date(now.getTime() + input.durationMinutes * 60000).toISOString()
      : null;
  return {
    isPaused: true,
    reason: input.reason,
    customNote: input.customNote?.trim() || undefined,
    durationMinutes: input.durationMinutes,
    pausedAt,
    expiresAt,
  };
}

export function formatCountdownMs(remainingMs: number): string {
  if (remainingMs <= 0) return '00:00';
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
      seconds
    ).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function evaluateOrderPauseStatus(
  restaurant: Pick<Restaurant, 'orderPause'>,
  now: Date = new Date()
): OrderPauseEvaluation {
  const pause = restaurant.orderPause;
  if (!pause || !pause.isPaused) {
    return {
      isPaused: false,
      expired: false,
      reason: null,
      expiresAt: null,
      remainingMs: 0,
      countdownLabel: '',
      statusLabel: 'Accepting Orders',
    };
  }

  if (pause.expiresAt === null) {
    return {
      isPaused: true,
      expired: false,
      reason: pause.reason,
      customNote: pause.customNote,
      expiresAt: null,
      remainingMs: 0,
      countdownLabel: 'Manual resume required',
      statusLabel: 'Temporarily Paused',
    };
  }

  const remainingMs = new Date(pause.expiresAt).getTime() - now.getTime();
  if (Number.isNaN(remainingMs) || remainingMs <= 0) {
    return {
      isPaused: false,
      expired: true,
      reason: pause.reason,
      customNote: pause.customNote,
      expiresAt: pause.expiresAt,
      remainingMs: 0,
      countdownLabel: '00:00',
      statusLabel: 'Accepting Orders',
    };
  }

  return {
    isPaused: true,
    expired: false,
    reason: pause.reason,
    customNote: pause.customNote,
    expiresAt: pause.expiresAt,
    remainingMs,
    countdownLabel: formatCountdownMs(remainingMs),
    statusLabel: 'Temporarily Paused',
  };
}

export function isWithinOperatingHours(
  openingHours: OpeningHours[] | undefined,
  now: Date = new Date()
): boolean {
  if (!openingHours || openingHours.length === 0) return true;
  const fullDay = WEEKDAY_NAMES[now.getDay()].toLowerCase();
  const shortDay = SHORT_DAYS[now.getDay()].toLowerCase();
  const todayEntry = openingHours.find(
    (h) => h.day.toLowerCase() === fullDay || h.day.toLowerCase() === shortDay
  );
  if (!todayEntry) return true;
  if (todayEntry.isClosed) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [openH, openM] = todayEntry.open.split(':').map(Number);
  const [closeH, closeM] = todayEntry.close.split(':').map(Number);
  if ([openH, openM, closeH, closeM].some((v) => Number.isNaN(v))) return true;
  const openMins = openH * 60 + openM;
  const closeMins = closeH * 60 + closeM;
  if (closeMins <= openMins) {
    return nowMinutes >= openMins || nowMinutes < closeMins;
  }
  return nowMinutes >= openMins && nowMinutes < closeMins;
}

export function canRestaurantAcceptOrders(
  restaurant: Pick<
    Restaurant,
    'id' | 'isOpen' | 'openingHours' | 'dailyOrderLimitEnabled' | 'maxDailyOrders' | 'orderPause'
  >,
  orders: Order[],
  now: Date = new Date()
): { allowed: boolean; reason: string | null } {
  const pauseStatus = evaluateOrderPauseStatus(restaurant, now);
  if (pauseStatus.isPaused) {
    const suffix = pauseStatus.expiresAt
      ? ` (resumes in ${pauseStatus.countdownLabel})`
      : ' (until manually resumed)';
    return {
      allowed: false,
      reason: `Order acceptance is temporarily paused: ${pauseStatus.reason}${suffix}.`,
    };
  }
  if (!restaurant.isOpen) {
    return { allowed: false, reason: 'Restaurant is currently marked closed.' };
  }
  if (!isWithinOperatingHours(restaurant.openingHours, now)) {
    return { allowed: false, reason: 'Restaurant is currently outside operating hours.' };
  }
  const capacity = evaluateDailyOrderCapacity(restaurant, orders, now);
  if (capacity.capacityReached) {
    return {
      allowed: false,
      reason: `Daily order capacity reached (${capacity.acceptedTodayCount}/${capacity.maxDailyOrders}).`,
    };
  }
  return { allowed: true, reason: null };
}
