import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [items, unreadCount] = await Promise.all([
      db.notification.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      db.notification.count({ where: { userId: session.user.id, readAt: null } }),
    ]);

    return NextResponse.json({ items, unreadCount });
  } catch (e) {
    console.error("Notifications GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
