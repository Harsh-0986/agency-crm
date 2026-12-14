import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { getProjectAccess } from "@/lib/project-access";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; updateId: string }> }) {
  try {
    const { id, updateId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;
    if (access.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await db.projectUpdate.delete({ where: { id: updateId, projectId: id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Update DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
