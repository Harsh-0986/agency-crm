import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";

const schema = z.object({
  name: z.string().min(1),
  totalPromised: z.coerce.number().int().min(0),
  doneTillDate: z.coerce.number().int().min(0),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const items = await db.deliverable.findMany({ where: { projectId: id }, orderBy: { createdAt: "asc" } });
    return NextResponse.json(items);
  } catch (e) {
    console.error("Deliverables GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

    const item = await db.deliverable.create({
      data: { projectId: id, name: v.data.name, totalPromised: v.data.totalPromised, doneTillDate: v.data.doneTillDate },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (e) {
    console.error("Deliverables POST error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
