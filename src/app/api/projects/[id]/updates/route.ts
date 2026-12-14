import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";
import { notifyProjectClients } from "@/lib/notifications";

const schema = z.object({
  title: z.string().min(1),
  body: z.string().optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const items = await db.projectUpdate.findMany({ where: { projectId: id }, orderBy: { createdAt: "desc" } });
    return NextResponse.json(items);
  } catch (e) {
    console.error("Updates GET error:", e);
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

    const item = await db.projectUpdate.create({
      data: {
        projectId: id,
        title: v.data.title,
        body: v.data.body || null,
        createdById: access.userId,
        createdByName: (access as any).userName ?? null,
      },
    });
    await notifyProjectClients({
      projectId: id,
      title: "New project update",
      body: item.title,
      href: `/dashboard/projects/${id}`,
      excludeUserId: access.userId,
    }).catch(() => null);

    return NextResponse.json(item, { status: 201 });
  } catch (e) {
    console.error("Updates POST error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
