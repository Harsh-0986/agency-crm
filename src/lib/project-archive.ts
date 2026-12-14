import { db } from "@/lib/db";

const ARCHIVE_AFTER_MS = 24 * 60 * 60 * 1000;

export async function autoArchiveCompletedProjects() {
  const cutoff = new Date(Date.now() - ARCHIVE_AFTER_MS);

  // Backfill completedAt for completed projects that don't have it
  await db.project.updateMany({
    where: { stage: "COMPLETED", completedAt: null, archivedAt: null },
    data: { completedAt: new Date() },
  });

  // Archive completed projects past 24h
  const result = await db.project.updateMany({
    where: {
      archivedAt: null,
      stage: "COMPLETED",
      completedAt: { lte: cutoff },
    },
    data: { archivedAt: new Date() },
  });

  return result.count;
}

export function projectCompletionPatch(stage: string, existing: { stage: string; completedAt: Date | null; archivedAt: Date | null }) {
  if (stage === "COMPLETED") {
    return {
      completedAt: existing.stage === "COMPLETED" ? (existing.completedAt ?? new Date()) : new Date(),
      archivedAt: null,
    };
  }
  // moved out of completed -> clear archive markers
  if (existing.stage === "COMPLETED" || existing.archivedAt || existing.completedAt) {
    return { completedAt: null, archivedAt: null };
  }
  return {};
}
