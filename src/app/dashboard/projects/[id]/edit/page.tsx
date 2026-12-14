import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import EditProjectClient from "./EditProjectClient";
import { Skeleton } from "@/components/ui/skeleton";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard/projects");
  if (session.user.mustChangePassword) redirect("/change-password");

  const { id } = await params;
  return (
    <Suspense fallback={<div className="space-y-4 max-w-3xl"><Skeleton className="h-8 w-48" /><Skeleton className="h-96 w-full" /></div>}>
      <EditProjectData id={id} />
    </Suspense>
  );
}

async function EditProjectData({ id }: { id: string }) {
  const [project, employees] = await Promise.all([
    db.project.findUnique({
      where: { id },
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
    }),
    db.user.findMany({
      where: { role: { in: ["EMPLOYEE", "CLIENT"] }, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
  ]);

  if (!project) notFound();
  return <EditProjectClient project={project as any} employees={employees} />;
}
