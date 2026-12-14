import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import ProjectDetailClient from "./ProjectDetailClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { autoArchiveCompletedProjects } from "@/lib/project-archive";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  const { id } = await params;
  return (
    <Suspense fallback={<SkeletonPage />}>
      <ProjectData id={id} session={session} />
    </Suspense>
  );
}

async function ProjectData({ id, session }: { id: string; session: any }) {
  await autoArchiveCompletedProjects().catch(() => null);

  const project = await db.project.findUnique({
    where: { id },
    include: {
      assignments: { include: { user: { select: { id: true, name: true, email: true, role: true, phone: true } } } },
      deliverables: { orderBy: { createdAt: "asc" } },
      updates: { orderBy: { createdAt: "desc" } },
      comments: { orderBy: { createdAt: "asc" }, take: 200 },
    },
  });

  if (!project) notFound();

  const isOwner = session.user.role === "OWNER";
  const isAssigned = project.assignments.some((a) => a.userId === session.user.id);
  if (!isOwner && !isAssigned) redirect("/dashboard/projects");

  const role = session.user.role;
  const [tasks, employees] = await Promise.all([
    db.task.findMany({
      where: {
        projectId: id,
        ...(isOwner || role === "CLIENT" ? {} : { assignments: { some: { userId: session.user.id } } }),
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: { assignments: { include: { user: { select: { id: true, name: true, email: true, role: true, phone: true } } } } },
    }),
    isOwner
      ? db.user.findMany({ where: { role: { in: ["EMPLOYEE", "CLIENT"] }, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } })
      : Promise.resolve([]),
  ]);

  const safeProject = isOwner
    ? { ...project, tasks }
    : {
        id: project.id,
        name: project.name,
        clientName: project.clientName,
        phone: project.phone,
        stage: project.stage,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        completedAt: project.completedAt,
        archivedAt: project.archivedAt,
        assignments: [],
        deliverables: project.deliverables,
        updates: project.updates,
        comments: project.comments,
        tasks,
        ownerName: null,
        reference: null,
        amountRs: null,
        completed: false,
        paymentStatus: "PENDING",
        notes: null,
      };

  return <ProjectDetailClient session={session} project={safeProject as any} employees={employees} />;
}

function SkeletonPage() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({length:3}).map((_,i)=>(<Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>))}
      </div>
      <Card><CardHeader className="border-b"><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="p-5 space-y-3">{Array.from({length:4}).map((_,i)=>(<Skeleton key={i} className="h-12 w-full" />))}</CardContent></Card>
    </div>
  );
}
