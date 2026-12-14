import { db } from "@/lib/db";

export async function notifyProjectClients(opts: {
  projectId: string;
  title: string;
  body?: string;
  href?: string;
  excludeUserId?: string | null;
}) {
  const assignments = await db.projectAssignment.findMany({
    where: { projectId: opts.projectId, user: { role: "CLIENT", isActive: true } },
    select: { userId: true },
  });

  const userIds = assignments
    .map((a) => a.userId)
    .filter((id) => id !== opts.excludeUserId);

  if (userIds.length === 0) return;

  await db.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      title: opts.title,
      body: opts.body || null,
      href: opts.href || null,
    })),
  });
}
