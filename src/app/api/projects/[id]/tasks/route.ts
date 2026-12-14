import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";
import { logAudit } from "@/lib/audit";
import { notifyProjectClients } from "@/lib/notifications";

const schema = z.object({
  name: z.string().min(1),
  priority: z.enum(["LOW","MEDIUM","HIGH","URGENT"]).optional(),
  status: z.enum(["TODO","IN_PROGRESS","IN_MEETING","IN_REVIEW","COMPLETED"]).optional(),
  startDate: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  percentComplete: z.coerce.number().min(0).max(100).optional(),
  remarks: z.string().optional(),
  links: z.string().optional(),
  content: z.string().optional(),
  assigneeIds: z.array(z.string()).optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const isOwner = access.role === "OWNER";
    const isClient = access.role === "CLIENT";
    const tasks = await db.task.findMany({
      where: {
        projectId: id,
        ...(!isOwner && !isClient ? { assignments: { some: { userId: access.userId! } } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });
    return NextResponse.json(tasks);
  } catch (e) {
    console.error("Tasks GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data", details: v.error.flatten() }, { status: 400 });
    const d = v.data;

    const assigneeIds = Array.from(new Set([
      ...(d.assigneeIds || []),
      ...(access.userId ? [access.userId] : []),
    ]));

    const task = await db.task.create({
      data: {
        projectId: id,
        name: d.name,
        priority: d.priority || "MEDIUM",
        status: d.status || "TODO",
        startDate: d.startDate ? new Date(d.startDate) : null,
        dueDate: d.dueDate ? new Date(d.dueDate) : null,
        percentComplete: d.percentComplete ?? 0,
        remarks: d.remarks || null,
        links: d.links || null,
        content: d.content || null,
        assignments: assigneeIds.length ? { create: assigneeIds.map((userId) => ({ userId })) } : undefined,
      },
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });

    await logAudit({
      entityType: "TASK",
      entityId: task.id,
      action: "CREATED",
      actorId: access.userId,
      actorName: (access as any).userName ?? null,
      details: { projectId: id, name: task.name, status: task.status, priority: task.priority },
    });

    await notifyProjectClients({
      projectId: id,
      title: "New task added",
      body: `"${task.name}" was added.`,
      href: `/dashboard/projects/${id}`,
      excludeUserId: access.userId,
    }).catch(() => null);

    return NextResponse.json(task, { status: 201 });
  } catch (e) {
    console.error("Tasks POST error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
