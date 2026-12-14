import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import ProjectsClient from "./ProjectsClient";
import { autoArchiveCompletedProjects } from "@/lib/project-archive";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function ProjectsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <ProjectsData session={session} />
    </Suspense>
  );
}

async function ProjectsData({ session }: { session: any }) {
  await autoArchiveCompletedProjects().catch(() => null);
  const isOwner = session.user.role === "OWNER";

  const [projects, employees] = await Promise.all([
    db.project.findMany({
      where: {
        archivedAt: null,
        ...(isOwner ? {} : { assignments: { some: { userId: session.user.id } } }),
      },
      orderBy: { createdAt: "desc" },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { tasks: true } },
      },
    }),
    isOwner
      ? db.user.findMany({
          where: { role: "EMPLOYEE", isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true, role: true },
        })
      : Promise.resolve([]),
  ]);

  const safeProjects = isOwner
    ? projects
    : projects.map((p) => ({
        id: p.id,
        name: p.name,
        clientName: p.clientName,
        phone: p.phone,
        stage: p.stage,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        assignments: [],
        _count: { tasks: 0 },
        ownerName: null,
        reference: null,
        amountRs: null,
        completed: false,
        paymentStatus: "PENDING",
        notes: null,
      }));

  return <ProjectsClient session={session} initialProjects={safeProjects as any} employees={employees} />;
}

function ProjectsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div><Skeleton className="h-8 w-32" /><Skeleton className="mt-2 h-4 w-56" /></div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({length:4}).map((_,i)=>(<Card key={i}><CardHeader className="border-b"><Skeleton className="h-5 w-24" /></CardHeader><CardContent className="p-4 space-y-3">{Array.from({length:3}).map((_,j)=>(<Skeleton key={j} className="h-20 w-full" />))}</CardContent></Card>))}
      </div>
    </div>
  );
}
