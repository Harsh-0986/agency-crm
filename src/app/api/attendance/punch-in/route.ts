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

    // Check if attendance record exists for today
    let attendance = await db.attendance.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: today,
        },
      },
    });

    if (attendance) {
      // Already has attendance record for today
      if (attendance.punchIn) {
        return NextResponse.json({ error: "Already punched in today" }, { status: 400 });
      }
      // Update existing record with punch in
      attendance = await db.attendance.update({
        where: { id: attendance.id },
        data: {
          punchIn: now,
          status: "PRESENT",
        },
      });
    } else {
      // Create new attendance record
      attendance = await db.attendance.create({
        data: {
          userId: session.user.id,
          date: today,
          punchIn: now,
          status: "PRESENT",
        },
      });
    }

    return NextResponse.json({ success: true, attendance });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}