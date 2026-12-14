import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import AttendanceClient from "./AttendanceClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  const params = await searchParams;
  const monthParam = params.month || format(new Date(), "yyyy-MM");
  const [year, monthNum] = monthParam.split("-").map(Number);
  const currentMonth = new Date(year, monthNum - 1, 1);

  return (
    <Suspense key={monthParam} fallback={<AttendanceSkeleton />}>
      <AttendanceData
        userId={session.user.id}
        session={session}
        currentMonth={currentMonth}
      />
    </Suspense>
  );
}

async function AttendanceData({
  userId,
  session,
  currentMonth,
}: {
  userId: string;
  session: any;
  currentMonth: Date;
}) {
  const startDate = startOfMonth(currentMonth);
  const endDate = endOfMonth(currentMonth);

  const attendance = await db.attendance.findMany({
    where: { userId, date: { gte: startDate, lte: endDate } },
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

function AttendanceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Skeleton className="h-8 w-44" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-20" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-4 w-16" /><Skeleton className="mt-2 h-8 w-10" /></CardContent></Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="border-b"><Skeleton className="h-5 w-24" /><Skeleton className="mt-2 h-4 w-48" /></CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="border-b"><Skeleton className="h-5 w-20" /><Skeleton className="mt-2 h-4 w-28" /></CardHeader>
          <CardContent className="p-5 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
