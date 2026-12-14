import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";

const schema = z.object({
  name: z.string().min(1).optional(),
  totalPromised: z.coerce.number().int().min(0).optional(),
  doneTillDate: z.coerce.number().int().min(0).optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; deliverableId: string }> }) {
  try {
    const { id, deliverableId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

    const item = await db.deliverable.update({
      where: { id: deliverableId, projectId: id },
      data: v.data,
    });
    return NextResponse.json(item);
  } catch (e) {
    console.error("Deliverable PUT error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; deliverableId: string }> }) {
  try {
    const { id, deliverableId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await db.deliverable.delete({ where: { id: deliverableId, projectId: id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Deliverable DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
