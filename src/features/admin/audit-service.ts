import { countFailedSince } from "@/features/notifications/notification-repository";
import { and, count, desc, eq, sql, type SQL } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import type { AuditMetadata } from "@/server/audit/audit";
import { appointments, auditLog, clinics, doctors, reviews, user } from "@/server/db/schema";

export const auditPageSize = 25;

export type AuditRow = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: AuditMetadata;
  timestamp: Date;
  actorName: string | null;
  actorEmail: string | null;
};

export async function listAuditLog(
  filter: { action?: string; resourceType?: string },
  page: number,
): Promise<{ rows: AuditRow[]; total: number }> {
  const conditions: SQL[] = [];
  if (filter.action) {
    conditions.push(eq(auditLog.action, filter.action));
  }
  if (filter.resourceType) {
    conditions.push(eq(auditLog.resourceType, filter.resourceType));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const database = getDatabase();

  const [rows, totals] = await Promise.all([
    database
      .select({
        id: auditLog.id,
        action: auditLog.action,
        resourceType: auditLog.resourceType,
        resourceId: auditLog.resourceId,
        metadata: auditLog.metadata,
        timestamp: auditLog.timestamp,
        actorName: user.name,
        actorEmail: user.email,
      })
      .from(auditLog)
      .leftJoin(user, eq(user.id, auditLog.actorId))
      .where(where)
      .orderBy(desc(auditLog.timestamp), desc(auditLog.id))
      .limit(auditPageSize)
      .offset((page - 1) * auditPageSize),
    database.select({ total: count() }).from(auditLog).where(where),
  ]);
  return { rows, total: totals[0]?.total ?? 0 };
}

export async function listAuditActions(): Promise<string[]> {
  const rows = await getDatabase()
    .selectDistinct({ action: auditLog.action })
    .from(auditLog)
    .orderBy(auditLog.action);
  return rows.map((row) => row.action);
}

export type PlatformOverview = {
  pendingClinics: number;
  pendingDoctors: number;
  pendingReviews: number;
  users: number;
  upcomingAppointments: number;
  failedNotifications: number;
};

export async function getPlatformOverview(now: Date): Promise<PlatformOverview> {
  const database = getDatabase();
  const filtered = (condition: SQL) =>
    sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
  const [clinicRows, doctorRows, reviewRows, userRows, appointmentRows] = await Promise.all([
    database
      .select({ total: filtered(sql`${clinics.verificationStatus} = 'pending'`) })
      .from(clinics),
    database
      .select({ total: filtered(sql`${doctors.verificationStatus} = 'pending'`) })
      .from(doctors),
    database
      .select({ total: filtered(sql`${reviews.moderationStatus} = 'pending'`) })
      .from(reviews),
    database.select({ total: count() }).from(user),
    database
      .select({
        total: filtered(
          sql`${appointments.status} in ('confirmed', 'pending') and ${appointments.startsAt} >= ${now}`,
        ),
      })
      .from(appointments),
  ]);
  return {
    pendingClinics: clinicRows[0]?.total ?? 0,
    pendingDoctors: doctorRows[0]?.total ?? 0,
    pendingReviews: reviewRows[0]?.total ?? 0,
    users: userRows[0]?.total ?? 0,
    upcomingAppointments: appointmentRows[0]?.total ?? 0,
    failedNotifications: await countFailedSince(new Date(now.getTime() - 24 * 60 * 60 * 1000)),
  };
}
