import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import EmployeeDetailClient from "./EmployeeDetailClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard");
  if (session.user.mustChangePassword) redirect("/change-password");

  const { id } = await params;
  return (
    <Suspense fallback={<SkeletonPage />}>
      <EmployeeDetailData id={id} />
    </Suspense>
  );
}

async function EmployeeDetailData({ id }: { id: string }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const employee = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      employeeId: true,
      department: true,
      position: true,
      phone: true,
      address: true,
      hireDate: true,
      isActive: true,
      createdAt: true,
      role: true,
      projectAssignments: {
        include: { project: { select: { id: true, name: true, stage: true, clientName: true } } },
        orderBy: { createdAt: "desc" },
      },
      taskAssignments: {
        include: {
          task: {
            select: {
              id: true,
              name: true,
              status: true,
              priority: true,
              dueDate: true,
              percentComplete: true,
              updatedAt: true,
              projectId: true,
              project: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      attendances: {
        where: { date: { gte: thirtyDaysAgo } },
        orderBy: { date: "desc" },
      },
    },
  });

  if (!employee || employee.role !== "EMPLOYEE") notFound();

  const monthAttendances = await db.attendance.findMany({
    where: { userId: id, date: { gte: monthStart, lte: monthEnd } },
    orderBy: { date: "desc" },
  });

  return <EmployeeDetailClient employee={employee as any} monthAttendances={monthAttendances as any} backHref="/dashboard/employees" />;
}

function SkeletonPage() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="p-5"><Skeleton className="h-4 w-24" /><Skeleton className="mt-3 h-8 w-16" /></CardContent></Card>
        ))}
      </div>
      <Card><CardHeader><Skeleton className="h-5 w-40" /></CardHeader><CardContent className="p-5"><Skeleton className="h-40 w-full" /></CardContent></Card>
    </div>
  );
}
