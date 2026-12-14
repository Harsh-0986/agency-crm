import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import ClientsClient from "./ClientsClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default async function ClientsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<SkeletonPage />}>
      <ClientsData />
    </Suspense>
  );
}

async function ClientsData() {
  const clients = await db.user.findMany({
    where: { role: "CLIENT" },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, employeeId: true, phone: true, isActive: true, createdAt: true },
  });
  return <ClientsClient initialClients={clients as any} />;
}

function SkeletonPage() {
  return (
    <div className="space-y-6">
      <div><Skeleton className="h-8 w-40" /><Skeleton className="mt-2 h-4 w-64" /></div>
      <Card><CardHeader className="border-b"><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="p-5 space-y-3">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>
    </div>
  );
}
