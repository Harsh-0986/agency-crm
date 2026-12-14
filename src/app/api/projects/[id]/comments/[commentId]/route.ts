import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { getProjectAccess } from "@/lib/project-access";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  try {
    const { id, commentId } = await params;
    const access = await getProjectAccess(req, id);
    if (!access.ok) return access.response;

    const comment = await db.projectComment.findUnique({ where: { id: commentId } });
    if (!comment || comment.projectId !== id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isOwner = access.role === "OWNER";
    const isAuthor = comment.userId && comment.userId === access.userId;
    if (!isOwner && !isAuthor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await db.projectComment.delete({ where: { id: commentId } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Comment DELETE error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
