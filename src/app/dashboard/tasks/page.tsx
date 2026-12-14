import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import TasksClient from "./TasksClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function TasksPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<TasksSkeleton />}>
      <TasksData session={session} />
    </Suspense>
  );
}

async function TasksData({ session }: { session: any }) {
  const isOwner = session.user.role === "OWNER";
  const role = session.user.role;
  const [tasks, projects] = await Promise.all([
    db.task.findMany({
      where: isOwner
        ? {}
        : role === "CLIENT"
          ? { project: { assignments: { some: { userId: session.user.id } } } }
          : { assignments: { some: { userId: session.user.id } } },
      orderBy: { createdAt: "desc" },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        project: { select: { id: true, name: true, stage: true } },
      },
    }),
    db.project.findMany({
      where: isOwner ? {} : { assignments: { some: { userId: session.user.id } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return <TasksClient session={session} initialTasks={tasks as any} projects={projects} />;
}

function TasksSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div><Skeleton className="h-8 w-28" /><Skeleton className="mt-2 h-4 w-56" /></div>
        <Skeleton className="h-9 w-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="border-b"><Skeleton className="h-5 w-24" /></CardHeader>
            <CardContent className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, j) => (<Skeleton key={j} className="h-24 w-full" />))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
