import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  if (session.user.mustChangePassword) {
    redirect("/change-password");
  }

  // Get recent attendance for the user
  const recentAttendance = await db.attendance.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
    take: 5,
  });

  // Get today's attendance
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayAttendance = await db.attendance.findUnique({
    where: {
      userId_date: {
        userId: session.user.id,
        date: today,
      },
    },
  });

  // Get stats for the month
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthlyAttendance = await db.attendance.findMany({
    where: {
      userId: session.user.id,
      date: { gte: startOfMonth },
    },
  });

  const stats = {
    present: monthlyAttendance.filter((a) => a.status === "PRESENT").length,
    late: monthlyAttendance.filter((a) => a.status === "LATE").length,
    absent: monthlyAttendance.filter((a) => a.status === "ABSENT").length,
    halfDay: monthlyAttendance.filter((a) => a.status === "HALF_DAY").length,
    onLeave: monthlyAttendance.filter((a) => a.status === "ON_LEAVE").length,
  };

  return (
    <DashboardClient
      session={session}
      recentAttendance={recentAttendance}
      todayAttendance={todayAttendance}
      stats={stats}
    />
  );
}