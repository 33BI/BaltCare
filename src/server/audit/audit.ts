import type { Executor } from "@/server/db/client";
import { auditLog } from "@/server/db/schema";

export type AuditMetadata = Record<string, string | number | boolean | null>;

export type AuditEntry = {
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: AuditMetadata;
};

export async function recordAudit(executor: Executor, entry: AuditEntry): Promise<void> {
  await executor.insert(auditLog).values({
    actorId: entry.actorId,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    metadata: entry.metadata ?? {},
  });
}
