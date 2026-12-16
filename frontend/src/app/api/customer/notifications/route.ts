import { NextResponse } from 'next/server';
import {
  dispatchCustomerNotification,
  listCustomerNotifications,
  markNotificationRead,
  updateOptInPrefs,
} from '@/lib/notificationsStoreServer';
import type { NotificationType } from '@/types';

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });
  return NextResponse.json(listCustomerNotifications(userId));
}

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as {
      targetUserId?: string;
      type?: NotificationType;
      title?: string;
      message?: string;
      actionUrl?: string;
    };
    if (!body.type || !body.title?.trim() || !body.message?.trim()) {
      return NextResponse.json({ error: 'type, title, and message are required.' }, { status: 400 });
    }

    const result = dispatchCustomerNotification({
      userId: body.targetUserId?.trim() || userId,
      type: body.type,
      title: body.title,
      message: body.message,
      actionUrl: body.actionUrl,
    });
    return NextResponse.json(result, { status: result.delivered ? 201 : 200 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const userId = req.headers.get('x-user-id')?.trim();
  if (!userId) return NextResponse.json({ error: 'Authentication required (x-user-id).' }, { status: 401 });

  try {
    const body = (await req.json()) as {
      notificationId?: string;
      markAllRead?: boolean;
      orderUpdates?: boolean;
      promotions?: boolean;
    };

    const updatedPreferences =
      body.orderUpdates !== undefined || body.promotions !== undefined
        ? updateOptInPrefs(userId, {
            ...(body.orderUpdates !== undefined ? { orderUpdates: Boolean(body.orderUpdates) } : {}),
            ...(body.promotions !== undefined ? { promotions: Boolean(body.promotions) } : {}),
          })
        : undefined;

    const markedCount =
      body.markAllRead || body.notificationId
        ? markNotificationRead(userId, body.markAllRead ? undefined : body.notificationId)
        : 0;

    return NextResponse.json({
      markedCount,
      ...(updatedPreferences ? { preferences: updatedPreferences } : {}),
      ...listCustomerNotifications(userId),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
