import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    // Find today's attendance record
    const attendance = await db.attendance.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: today,
        },
      },
    });

    if (!attendance) {
      return NextResponse.json({ error: "No attendance record found for today" }, { status: 400 });
    }

    if (!attendance.punchIn) {
      return NextResponse.json({ error: "Must punch in first" }, { status: 400 });
    }

    if (attendance.punchOut) {
      return NextResponse.json({ error: "Already punched out today" }, { status: 400 });
    }

    // Update with punch out
    const updated = await db.attendance.update({
      where: { id: attendance.id },
      data: {
        punchOut: now,
      },
    });

    return NextResponse.json({ success: true, attendance: updated });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}