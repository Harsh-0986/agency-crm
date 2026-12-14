import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";

const schema = z.object({
  name: z.string().min(1).optional(),
  clientName: z.string().optional(),
  phone: z.string().optional(),
  ownerName: z.string().optional(),
  reference: z.string().optional(),
  stage: z.enum(["TODO","IN_PROGRESS","IN_MEETING","IN_REVIEW","COMPLETED"]).optional(),
  amountRs: z.coerce.number().nullable().optional(),
  completed: z.boolean().optional(),
  paymentStatus: z.enum(["PENDING","PARTIAL","PAID"]).optional(),
  notes: z.string().optional(),
  assigneeIds: z.array(z.string()).optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const project = await db.project.findUnique({
      where: { id },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        tasks: {
          orderBy: { createdAt: "desc" },
          include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
        },
      },
    });
    return NextResponse.json(project);
  } catch (e) {
    console.error("Project GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data", details: v.error.flatten() }, { status: 400 });
    const d = v.data;

    const data: any = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.clientName !== undefined) data.clientName = d.clientName || null;
    if (d.phone !== undefined) data.phone = d.phone || null;
    if (d.ownerName !== undefined) data.ownerName = d.ownerName || null;
    if (d.reference !== undefined) data.reference = d.reference || null;
    if (d.stage !== undefined) {
      const existing = await db.project.findUnique({ where: { id }, select: { stage: true, completedAt: true, archivedAt: true } });
      data.stage = d.stage;
      if (d.stage === "COMPLETED") {
        data.completedAt = existing?.stage === "COMPLETED" ? (existing.completedAt ?? new Date()) : new Date();
        data.archivedAt = null;
        data.completed = true;
      } else {
        data.completedAt = null;
        data.archivedAt = null;
        if (d.completed === undefined) data.completed = false;
      }
    }
    if (d.amountRs !== undefined) data.amountRs = d.amountRs;
    if (d.completed !== undefined) data.completed = d.completed;
    if (d.paymentStatus !== undefined) data.paymentStatus = d.paymentStatus;
    if (d.notes !== undefined) data.notes = d.notes || null;

    if (d.assigneeIds) {
      data.assignments = {
        deleteMany: {},
        create: d.assigneeIds.map((userId) => ({ userId })),
      };
    }

    const project = await db.project.update({
      where: { id },
      data,
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { tasks: true } },
      },
    });
    return NextResponse.json(project);
  } catch (e) {
    console.error("Project PUT error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await db.project.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Project DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
