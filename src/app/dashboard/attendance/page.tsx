import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import AttendanceClient from "./AttendanceClient";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  if (session.user.mustChangePassword) {
    redirect("/change-password");
  }

  const params = await searchParams;
  const monthParam = params.month || format(new Date(), "yyyy-MM");
  const [year, month] = monthParam.split("-").map(Number);
  const currentMonth = new Date(year, month - 1, 1);
  const startDate = startOfMonth(currentMonth);
  const endDate = endOfMonth(currentMonth);

  const attendance = await db.attendance.findMany({
    where: {
      userId: session.user.id,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: { date: "desc" },
  });

  const prevMonth = format(subMonths(currentMonth, 1), "yyyy-MM");
  const nextMonth = format(addMonths(currentMonth, 1), "yyyy-MM");

  return (
    <AttendanceClient
      session={session}
      attendance={attendance}
      currentMonth={currentMonth}
      prevMonth={prevMonth}
      nextMonth={nextMonth}
    />
  );
}