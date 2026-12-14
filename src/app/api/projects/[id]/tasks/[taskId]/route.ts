import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";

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
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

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

    const task = await db.task.update({
      where: { id: taskId },
      data,
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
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
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await db.task.delete({ where: { id: taskId } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Task DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
