import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";
import { logAudit } from "@/lib/audit";
import { notifyProjectClients } from "@/lib/notifications";

const schema = z.object({
  name: z.string().min(1).optional(),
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

export async function GET(req: Request, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const { id, taskId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const task = await db.task.findFirst({
      where: { id: taskId, projectId: id },
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const isOwner = access.role === "OWNER";
    const isClient = access.role === "CLIENT";
    const isAssignedToTask = task.assignments.some((a) => a.user.id === access.userId);
    if (!isOwner && !isClient && !isAssignedToTask) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(task);
  } catch (e) {
    console.error("Task GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const { id, taskId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const existingForPerm = await db.task.findFirst({ where: { id: taskId, projectId: id }, include: { assignments: { select: { userId: true } } } });
    if (!existingForPerm) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const isOwner = access.role === "OWNER";
    const isAssignedToTask = existingForPerm.assignments.some((a) => a.userId === access.userId);
    if (!isOwner && !isAssignedToTask) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data", details: v.error.flatten() }, { status: 400 });
    const d = v.data;

    const data: any = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.priority !== undefined) data.priority = d.priority;
    if (d.status !== undefined) data.status = d.status;
    if (d.startDate !== undefined) data.startDate = d.startDate ? new Date(d.startDate) : null;
    if (d.dueDate !== undefined) data.dueDate = d.dueDate ? new Date(d.dueDate) : null;
    if (d.percentComplete !== undefined) data.percentComplete = d.percentComplete;
    if (d.remarks !== undefined) data.remarks = d.remarks || null;
    if (d.links !== undefined) data.links = d.links || null;
    if (d.content !== undefined) data.content = d.content || null;
    if (d.assigneeIds !== undefined) {
      data.assignments = {
        deleteMany: {},
        create: d.assigneeIds.map((userId) => ({ userId })),
      };
    }

    const before = await db.task.findUnique({ where: { id: taskId }, select: { name: true, status: true, priority: true, percentComplete: true, dueDate: true, startDate: true, remarks: true, links: true, content: true } });

    const task = await db.task.update({
      where: { id: taskId },
      data,
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
    });

    await logAudit({
      entityType: "TASK",
      entityId: taskId,
      action: "UPDATED",
      actorId: access.userId,
      actorName: (access as any).userName ?? null,
      details: { projectId: id, changes: d, before: before ?? null },
    });

    return NextResponse.json(task);
  } catch (e) {
    console.error("Task PUT error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  try {
    const { id, taskId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    // Any authenticated user with project access can edit/delete tasks

    const existing = await db.task.findUnique({ where: { id: taskId }, select: { name: true } });
    await db.task.delete({ where: { id: taskId } });

    await logAudit({
      entityType: "TASK",
      entityId: taskId,
      action: "DELETED",
      actorId: access.userId,
      actorName: (access as any).userName ?? null,
      details: { projectId: id, name: existing?.name ?? null },
    });

    await notifyProjectClients({
      projectId: id,
      title: "Task removed",
      body: `"${existing?.name ?? "Task"}" was removed.`,
      href: `/dashboard/projects/${id}`,
      excludeUserId: access.userId,
    }).catch(() => null);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Task DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
