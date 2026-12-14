import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function getProjectAccess(req: Request, projectId: string) {
  // API key = admin
  const authHeader = req.headers.get("authorization");
  const apiSecret = process.env.API_SECRET;
  if (apiSecret && authHeader === `Bearer ${apiSecret}`) {
    const project = await db.project.findUnique({ where: { id: projectId } });
    if (!project) return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
    return { ok: true as const, project, role: "OWNER" as const, userId: null as string | null, isOwner: true, isAssigned: true };
  }

  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false as const, response: NextResponse.json({ error: "Unauthorized", reason: "no_session" }, { status: 401 }) };
  }

  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { assignments: { select: { userId: true } } },
  });
  if (!project) return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };

  const isOwner = session.user.role === "OWNER";
  const isAssigned = project.assignments.some((a) => a.userId === session.user.id);

  if (!isOwner && !isAssigned) {
    return { ok: false as const, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { ok: true as const, project, role: session.user.role, userId: session.user.id, isOwner, isAssigned, userName: session.user.name ?? session.user.email ?? "User" };
}
