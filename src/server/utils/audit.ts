import { eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { auditLogs, notifications, users } from '../../db/schema.ts';
import { sendEmailIfConfigured } from './mailer.ts';

export async function recordAuditLog(params: {
  superuserId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  description: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      superuserId: params.superuserId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      description: params.description,
      metadata: params.metadata ?? {},
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
    throw new Error('Failed to persist audit record', { cause: err });
  }
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: string;
  relatedEventId?: string | null;
  sendEmail?: boolean;
}) {
  try {
    const [inserted] = await db
      .insert(notifications)
      .values({
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type ?? 'INFO',
        relatedEventId: params.relatedEventId ?? null,
      })
      .returning();

    if (params.sendEmail) {
      const [recipient] = await db
        .select({ email: users.email, remindersEnabled: users.remindersEnabled })
        .from(users)
        .where(eq(users.id, params.userId))
        .limit(1);

      if (recipient && recipient.remindersEnabled) {
        await sendEmailIfConfigured({
          to: recipient.email,
          subject: `[EventHub] ${params.title}`,
          text: params.message,
        });
      }
    }

    return inserted;
  } catch (err) {
    console.error('Failed to create notification:', err);
    return null;
  }
}

export async function notifySuperusers(params: {
  title: string;
  message: string;
  type?: string;
  relatedEventId?: string | null;
}) {
  try {
    const admins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'SUPERUSER'));

    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        title: params.title,
        message: params.message,
        type: params.type ?? 'ADMIN_ALERT',
        relatedEventId: params.relatedEventId ?? null,
      });
    }
  } catch (err) {
    console.error('Failed to notify superusers:', err);
  }
}
