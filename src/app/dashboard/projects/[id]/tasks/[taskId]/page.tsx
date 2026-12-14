import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import TaskDetailClient from "./TaskDetailClient";
import { Skeleton } from "@/components/ui/skeleton";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string; taskId: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  const { id, taskId } = await params;
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-4 w-96" /><Skeleton className="h-96 w-full" /></div>}>
      <TaskData projectId={id} taskId={taskId} session={session} />
    </Suspense>
  );
}

async function TaskData({ projectId, taskId, session }: { projectId: string; taskId: string; session: any }) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { assignments: { select: { userId: true } } },
  });
  if (!project) notFound();

  const isOwner = session.user.role === "OWNER";
  const isAssigned = project.assignments.some((a) => a.userId === session.user.id);
  if (!isOwner && !isAssigned) redirect("/dashboard/projects");

  const task = await db.task.findFirst({
    where: { id: taskId, projectId },
    include: { assignments: { include: { user: { select: { id: true, name: true, email: true } } } } },
  });
  if (!task) notFound();

  const employees = isOwner
    ? await db.user.findMany({ where: { role: "EMPLOYEE", isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } })
    : [];

  return <TaskDetailClient session={session} project={{ id: project.id, name: project.name }} task={task as any} employees={employees} />;
}
