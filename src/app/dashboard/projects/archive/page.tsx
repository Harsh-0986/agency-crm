import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { autoArchiveCompletedProjects } from "@/lib/project-archive";
import ArchiveClient from "./ArchiveClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function ProjectsArchivePage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "OWNER") redirect("/dashboard");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <Suspense fallback={<ArchiveSkeleton />}>
      <ArchiveData session={session} />
    </Suspense>
  );
}

async function ArchiveData({ session }: { session: any }) {
  await autoArchiveCompletedProjects().catch(() => null);
  const isOwner = session.user.role === "OWNER";

  const projects = await db.project.findMany({
    where: {
      archivedAt: { not: null },
      ...(isOwner ? {} : { assignments: { some: { userId: session.user.id } } }),
    },
    orderBy: { archivedAt: "desc" },
    include: {
      assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
      _count: { select: { tasks: true } },
    },
  });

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
        completedAt: p.completedAt,
        archivedAt: p.archivedAt,
        assignments: [],
        _count: { tasks: 0 },
        ownerName: null,
        reference: null,
        amountRs: null,
        completed: true,
        paymentStatus: "PENDING",
        notes: null,
      }));

  return <ArchiveClient session={session} projects={safeProjects as any} />;
}

function ArchiveSkeleton() {
  return (
    <div className="space-y-6">
      <div><Skeleton className="h-8 w-40" /><Skeleton className="mt-2 h-4 w-64" /></div>
      <Card><CardHeader className="border-b"><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="p-5 space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>
    </div>
  );
}
