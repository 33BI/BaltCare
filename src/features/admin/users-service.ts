import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { recordAudit } from "@/server/audit/audit";
import { clinicMembers, clinics, session, user } from "@/server/db/schema";

export const usersPageSize = 20;

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: "patient" | "doctor" | "clinic_admin" | "platform_admin";
  status: "active" | "suspended";
  twoFactorEnabled: boolean;
  createdAt: Date;
  clinics: { id: string; displayName: string }[];
};

export type UserFailure =
  | "not_found"
  | "self_action"
  | "admin_protected"
  | "already_member"
  | "not_member"
  | "clinic_not_found"
  | "unchanged";

export type UserResult = { ok: true } | { ok: false; reason: UserFailure };

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export async function listUsers(
  query: string | undefined,
  page: number,
): Promise<{ users: AdminUserRow[]; total: number }> {
  const database = getDatabase();
  const pattern = query ? `%${escapeLike(query)}%` : undefined;
  const filter = pattern ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined;

  const [rows, totals] = await Promise.all([
    database
      .select()
      .from(user)
      .where(filter)
      .orderBy(desc(user.createdAt), desc(user.id))
      .limit(usersPageSize)
      .offset((page - 1) * usersPageSize),
    database.select({ total: count() }).from(user).where(filter),
  ]);
  if (rows.length === 0) {
    return { users: [], total: totals[0]?.total ?? 0 };
  }

  const memberships = await database
    .select({ userId: clinicMembers.userId, id: clinics.id, displayName: clinics.displayName })
    .from(clinicMembers)
    .innerJoin(clinics, eq(clinics.id, clinicMembers.clinicId))
    .where(
      inArray(
        clinicMembers.userId,
        rows.map((row) => row.id),
      ),
    );

  return {
    users: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      emailVerified: row.emailVerified,
      role: row.role,
      status: row.status,
      twoFactorEnabled: row.twoFactorEnabled,
      createdAt: row.createdAt,
      clinics: memberships
        .filter((membership) => membership.userId === row.id)
        .map((membership) => ({ id: membership.id, displayName: membership.displayName })),
    })),
    total: totals[0]?.total ?? 0,
  };
}

export async function setUserStatus(input: {
  adminId: string;
  userId: string;
  status: "active" | "suspended";
}): Promise<UserResult> {
  if (input.userId === input.adminId) {
    return { ok: false, reason: "self_action" };
  }
  return getDatabase().transaction(async (transaction) => {
    const [target] = await transaction
      .select()
      .from(user)
      .where(eq(user.id, input.userId))
      .for("update");
    if (!target) {
      return { ok: false, reason: "not_found" } as const;
    }
    if (target.role === "platform_admin") {
      return { ok: false, reason: "admin_protected" } as const;
    }
    if (target.status === input.status) {
      return { ok: false, reason: "unchanged" } as const;
    }
    await transaction
      .update(user)
      .set({ status: input.status, updatedAt: new Date() })
      .where(eq(user.id, input.userId));
    if (input.status === "suspended") {
      await transaction.delete(session).where(eq(session.userId, input.userId));
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "user.status_changed",
      resourceType: "user",
      resourceId: input.userId,
      metadata: { from: target.status, to: input.status },
    });
    return { ok: true } as const;
  });
}

export async function addClinicAdministrator(input: {
  adminId: string;
  userId: string;
  clinicId: string;
}): Promise<UserResult> {
  return getDatabase().transaction(async (transaction) => {
    const [target] = await transaction
      .select()
      .from(user)
      .where(eq(user.id, input.userId))
      .for("update");
    if (!target) {
      return { ok: false, reason: "not_found" } as const;
    }
    const [clinic] = await transaction
      .select({ id: clinics.id })
      .from(clinics)
      .where(eq(clinics.id, input.clinicId));
    if (!clinic) {
      return { ok: false, reason: "clinic_not_found" } as const;
    }
    const existing = await transaction
      .select()
      .from(clinicMembers)
      .where(
        and(eq(clinicMembers.clinicId, input.clinicId), eq(clinicMembers.userId, input.userId)),
      );
    if (existing.length > 0) {
      return { ok: false, reason: "already_member" } as const;
    }
    await transaction
      .insert(clinicMembers)
      .values({ clinicId: input.clinicId, userId: input.userId, role: "admin" });
    if (target.role === "patient") {
      await transaction.update(user).set({ role: "clinic_admin" }).where(eq(user.id, input.userId));
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "clinic.administrator_added",
      resourceType: "clinic",
      resourceId: input.clinicId,
      metadata: { userId: input.userId },
    });
    return { ok: true } as const;
  });
}

export async function removeClinicAdministrator(input: {
  adminId: string;
  userId: string;
  clinicId: string;
}): Promise<UserResult> {
  return getDatabase().transaction(async (transaction) => {
    const [target] = await transaction
      .select()
      .from(user)
      .where(eq(user.id, input.userId))
      .for("update");
    if (!target) {
      return { ok: false, reason: "not_found" } as const;
    }
    const removed = await transaction
      .delete(clinicMembers)
      .where(
        and(eq(clinicMembers.clinicId, input.clinicId), eq(clinicMembers.userId, input.userId)),
      )
      .returning({ userId: clinicMembers.userId });
    if (removed.length === 0) {
      return { ok: false, reason: "not_member" } as const;
    }
    const remaining = await transaction
      .select({ clinicId: clinicMembers.clinicId })
      .from(clinicMembers)
      .where(eq(clinicMembers.userId, input.userId));
    if (remaining.length === 0 && target.role === "clinic_admin") {
      await transaction.update(user).set({ role: "patient" }).where(eq(user.id, input.userId));
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "clinic.administrator_removed",
      resourceType: "clinic",
      resourceId: input.clinicId,
      metadata: { userId: input.userId },
    });
    return { ok: true } as const;
  });
}
