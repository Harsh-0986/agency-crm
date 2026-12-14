import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import CommentsClient from "./CommentsClient";
import { Skeleton } from "@/components/ui/skeleton";

export default async function ProjectCommentsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");
  const { id } = await params;
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-8 w-56" /><Skeleton className="h-96 w-full" /></div>}>
      <CommentsData id={id} session={session} />
    </Suspense>
  );
}

async function CommentsData({ id, session }: { id: string; session: any }) {
  const project = await db.project.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      assignments: { select: { userId: true } },
      comments: { orderBy: { createdAt: "asc" }, take: 300 },
    },
  });
  if (!project) notFound();

  const isOwner = session.user.role === "OWNER";
  const isAssigned = project.assignments.some((a) => a.userId === session.user.id);
  if (!isOwner && !isAssigned) redirect("/dashboard/projects");

  return <CommentsClient session={session} project={{ id: project.id, name: project.name }} initialComments={project.comments as any} />;
}
