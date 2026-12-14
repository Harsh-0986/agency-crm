import { db } from "@/lib/db";

export async function logAudit(params: {
  entityType: string;
  entityId: string;
  action: string;
  actorId?: string | null;
  actorName?: string | null;
  details?: unknown;
}) {
  try {
    await db.auditLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        actorId: params.actorId ?? null,
        actorName: params.actorName ?? null,
        details: params.details ? JSON.stringify(params.details) : null,
      },
    });
  } catch (e) {
    console.error("Audit log error:", e);
  }
}
