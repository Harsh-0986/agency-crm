import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProjectAccess } from "@/lib/project-access";

const schema = z.object({ body: z.string().min(1).max(2000) });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const comments = await db.projectComment.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return NextResponse.json(comments);
  } catch (e) {
    console.error("Comments GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

    const comment = await db.projectComment.create({
      data: {
        projectId: id,
        userId: access.userId,
        userName: (access as any).userName ?? "User",
        userRole: access.role,
        body: v.data.body.trim(),
      },
    });

    return NextResponse.json(comment, { status: 201 });
  } catch (e) {
    console.error("Comments POST error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
