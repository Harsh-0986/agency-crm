import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    const apiSecret = process.env.API_SECRET;
    if (apiSecret && authHeader === `Bearer ${apiSecret}`) {
      const tasks = await db.task.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
          project: { select: { id: true, name: true, stage: true } },
        },
      });
      return NextResponse.json(tasks);
    }

    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const isOwner = session.user.role === "OWNER";
    const role = session.user.role;
    const tasks = await db.task.findMany({
      where: isOwner
        ? {}
        : role === "CLIENT"
          ? { project: { assignments: { some: { userId: session.user.id } } } }
          : { assignments: { some: { userId: session.user.id } } },
      orderBy: { createdAt: "desc" },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        project: { select: { id: true, name: true, clientName: true, phone: true, stage: true } },
      },
    });

    const result = isOwner
      ? tasks
      : tasks.map((t) => ({
          ...t,
          project: { id: t.project.id, name: t.project.name, clientName: t.project.clientName, phone: t.project.phone },
        }));

    return NextResponse.json(result);
  } catch (e) {
    console.error("Tasks GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
