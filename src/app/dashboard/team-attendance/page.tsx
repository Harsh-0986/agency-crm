import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import TeamAttendanceClient from "./TeamAttendanceClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default async function TeamAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard");
  if (session.user.mustChangePassword) redirect("/change-password");

  const params = await searchParams;
  const monthParam = params.month || format(new Date(), "yyyy-MM");
  const [year, monthNum] = monthParam.split("-").map(Number);
  const currentMonth = new Date(year, monthNum - 1, 1);

  return (
    <Suspense key={monthParam} fallback={<TeamAttendanceSkeleton />}>
      <TeamAttendanceData session={session} currentMonth={currentMonth} />
    </Suspense>
  );
}

async function TeamAttendanceData({
  session,
  currentMonth,
}: {
  session: any;
  currentMonth: Date;
}) {
  const startDate = startOfMonth(currentMonth);
  const endDate = endOfMonth(currentMonth);

  const employees = await db.user.findMany({
    where: { role: "EMPLOYEE", isActive: true },
    orderBy: { name: "asc" },
    include: {
      attendances: {
        where: { date: { gte: startDate, lte: endDate } },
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

function TeamAttendanceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Skeleton className="h-8 w-52" />
          <Skeleton className="mt-2 h-4 w-56" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-20" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-4 w-20" /><Skeleton className="mt-2 h-8 w-12" /></CardContent></Card>
        ))}
      </div>
      <Card>
        <CardHeader className="border-b"><Skeleton className="h-5 w-40" /></CardHeader>
        <CardContent className="p-5 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
