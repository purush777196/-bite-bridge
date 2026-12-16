import { MOCK_NOTIFICATIONS } from '@/mocks/engagement';
import type { Notification, NotificationType } from '@/types';
import { generateId } from '@/utils';

export interface NotificationOptIn {
  orderUpdates: boolean;
  promotions: boolean;
}

const notifications: Notification[] = MOCK_NOTIFICATIONS.map((n) => ({ ...n }));
const preferences = new Map<string, NotificationOptIn>();

export function getOptInPrefs(userId: string): NotificationOptIn {
  return preferences.get(userId) ?? { orderUpdates: true, promotions: true };
}

export function updateOptInPrefs(userId: string, patch: Partial<NotificationOptIn>): NotificationOptIn {
  const next = { ...getOptInPrefs(userId), ...patch };
  preferences.set(userId, next);
  return next;
}

export function listCustomerNotifications(userId: string) {
  const items = notifications.filter((n) => n.userId === userId);
  return {
    notifications: items,
    unreadCount: items.filter((n) => !n.isRead).length,
    preferences: getOptInPrefs(userId),
  };
}

export function markNotificationRead(userId: string, notificationId?: string): number {
  let count = 0;
  for (const n of notifications) {
    if (n.userId === userId && (!notificationId || n.id === notificationId) && !n.isRead) {
      n.isRead = true;
      count += 1;
    }
  }
  return count;
}

export function dispatchCustomerNotification(input: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
}): { delivered: true; notification: Notification } | { delivered: false; reason: string } {
  const prefs = getOptInPrefs(input.userId);
  if (input.type === 'promo_offer' && !prefs.promotions) {
    return { delivered: false, reason: 'Skipped: customer opted out of promotion notifications.' };
  }
  if (input.type.startsWith('order_') && !prefs.orderUpdates) {
    return { delivered: false, reason: 'Skipped: customer opted out of order notifications.' };
  }

  const notification: Notification = {
    id: generateId('notif-'),
    userId: input.userId,
    type: input.type,
    title: input.title.trim(),
    message: input.message.trim(),
    isRead: false,
    actionUrl: input.actionUrl,
    createdAt: new Date().toISOString(),
  };
  notifications.unshift(notification);
  return { delivered: true, notification };
}
