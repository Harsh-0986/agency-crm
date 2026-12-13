import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import TeamAttendanceClient from "./TeamAttendanceClient";

export default async function TeamAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "OWNER") {
    redirect("/dashboard");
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

  // Get all employees
  const employees = await db.user.findMany({
    where: {
      role: "EMPLOYEE",
      isActive: true,
    },
    orderBy: { name: "asc" },
    include: {
      attendances: {
        where: {
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
    },
  });

  const prevMonth = format(subMonths(currentMonth, 1), "yyyy-MM");
  const nextMonth = format(addMonths(currentMonth, 1), "yyyy-MM");

  return (
    <TeamAttendanceClient
      session={session}
      employees={employees}
      currentMonth={currentMonth}
      prevMonth={prevMonth}
      nextMonth={nextMonth}
    />
  );
}