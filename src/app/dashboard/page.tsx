import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import DashboardClient from "./DashboardClient";
import EmployeeDetailClient from "./employees/[id]/EmployeeDetailClient";
import ClientDashboardClient from "./ClientDashboardClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData userId={session.user.id} session={session} />
    </Suspense>
  );
}

async function DashboardData({
  userId,
  session,
}: {
  userId: string;
  session: any;
}) {
  const role = session.user.role;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  if (role === "CLIENT") {
    const projects = await db.project.findMany({
      where: { archivedAt: null, assignments: { some: { userId } } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, clientName: true, phone: true, stage: true,
        deliverables: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, totalPromised: true, doneTillDate: true } },
        updates: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, body: true, createdAt: true, createdByName: true } },
        tasks: {
          orderBy: [{ status: "asc" }, { createdAt: "desc" }],
          select: { id: true, name: true, status: true, priority: true, dueDate: true, percentComplete: true },
        },
        assignments: {
          include: { user: { select: { id: true, name: true, email: true, phone: true, role: true } } },
        },
      },
    });
    return <ClientDashboardClient session={session} projects={projects as any} />;
  }

  if (role === "EMPLOYEE") {
    const [employee, monthAttendances, todayAttendance] = await Promise.all([
      db.user.findUnique({
        where: { id: userId },
        select: {
          id: true, name: true, email: true, employeeId: true, department: true, position: true,
          phone: true, address: true, hireDate: true, isActive: true, createdAt: true, role: true,
          projectAssignments: {
            where: { project: { archivedAt: null } },
            include: { project: { select: { id: true, name: true, stage: true, clientName: true } } },
            orderBy: { createdAt: "desc" },
          },
          taskAssignments: {
            include: {
              task: {
                select: {
                  id: true, name: true, status: true, priority: true, dueDate: true, percentComplete: true, updatedAt: true, projectId: true,
                  project: { select: { id: true, name: true } },
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          attendances: { where: { date: { gte: thirtyDaysAgo } }, orderBy: { date: "desc" } },
        },
      }),
      db.attendance.findMany({ where: { userId, date: { gte: startOfMonth, lte: monthEnd } }, orderBy: { date: "desc" } }),
      db.attendance.findUnique({ where: { userId_date: { userId, date: today } } }),
    ]);

    if (employee) {
      return <EmployeeDetailClient employee={employee as any} monthAttendances={monthAttendances as any} title="My dashboard" todayAttendance={todayAttendance as any} canPunch />;
    }
  }

  const [recentAttendance, todayAttendance, monthlyAttendance] = await Promise.all([
    db.attendance.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 5 }),
    db.attendance.findUnique({ where: { userId_date: { userId, date: today } } }),
    db.attendance.findMany({ where: { userId, date: { gte: startOfMonth } } }),
  ]);

  const stats = {
    present: monthlyAttendance.filter((a) => a.status === "PRESENT").length,
    late: monthlyAttendance.filter((a) => a.status === "LATE").length,
    absent: monthlyAttendance.filter((a) => a.status === "ABSENT").length,
    halfDay: monthlyAttendance.filter((a) => a.status === "HALF_DAY").length,
    onLeave: monthlyAttendance.filter((a) => a.status === "ON_LEAVE").length,
  };

  return <DashboardClient session={session} recentAttendance={recentAttendance} todayAttendance={todayAttendance} stats={stats} />;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-2 h-4 w-72" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card><CardHeader className="border-b"><Skeleton className="h-5 w-20" /><Skeleton className="mt-2 h-4 w-48" /></CardHeader><CardContent className="p-5 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-24 w-full rounded-xl" /><Skeleton className="h-24 w-full rounded-xl" /></div><Skeleton className="h-10 w-36" /></CardContent></Card>
        <Card><CardHeader className="border-b"><Skeleton className="h-5 w-24" /><Skeleton className="mt-2 h-4 w-36" /></CardHeader><CardContent className="p-5"><div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => (<Skeleton key={i} className="h-20 w-full rounded-xl" />))}</div></CardContent></Card>
      </div>
      <Card><CardHeader className="border-b"><Skeleton className="h-5 w-36" /></CardHeader><CardContent className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => (<Skeleton key={i} className="h-12 w-full" />))}</CardContent></Card>
    </div>
  );
}
