import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import EmployeesClient from "./EmployeesClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default async function EmployeesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<EmployeesSkeleton />}>
      <EmployeesData session={session} />
    </Suspense>
  );
}

async function EmployeesData({ session }: { session: any }) {
  const employees = await db.user.findMany({
    where: { role: "EMPLOYEE" },
    orderBy: { createdAt: "desc" },
  });

  return <EmployeesClient session={session} employees={employees} />;
}

function EmployeesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Skeleton className="h-8 w-36" />
          <Skeleton className="mt-2 h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <Card>
        <CardHeader className="border-b"><Skeleton className="h-5 w-28" /></CardHeader>
        <CardContent className="p-5 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
