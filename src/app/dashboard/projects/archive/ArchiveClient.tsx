"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArchiveRestore, ArrowLeft } from "lucide-react";
import type { Session } from "next-auth";
import { toast } from "sonner";

type Project = {
  id: string;
  name: string;
  clientName: string | null;
  phone: string | null;
  stage: string;
  completedAt: string | Date | null;
  archivedAt: string | Date | null;
  ownerName: string | null;
  amountRs: number | null;
  paymentStatus: string;
  _count?: { tasks: number };
};

function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return format(dt, "MMM d, yyyy h:mm a");
}

export default function ArchiveClient({ session, projects }: { session: Session; projects: Project[] }) {
  const router = useRouter();
  const isOwner = session.user.role === "OWNER";

  const restore = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "IN_REVIEW" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to restore project");
        return;
      }
      toast.success("Project restored");
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Archived projects</h1>
          <p className="text-sm text-muted-foreground">
            Completed projects are archived automatically after 24 hours.
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push("/dashboard/projects")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to projects
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6 py-5">
          <CardTitle className="text-base font-semibold">Archive</CardTitle>
          <CardDescription className="mt-1">{projects.length} archived project{projects.length === 1 ? "" : "s"}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="px-6">Project</TableHead>
                  <TableHead className="px-6">Contact</TableHead>
                  {isOwner && <TableHead className="px-6">Owner</TableHead>}
                  {isOwner && <TableHead className="px-6">Payment</TableHead>}
                  <TableHead className="px-6">Completed</TableHead>
                  <TableHead className="px-6">Archived</TableHead>
                  {isOwner && <TableHead className="px-6 text-right">Action</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isOwner ? 7 : 4} className="px-6 py-10 text-center text-sm text-muted-foreground">
                      No archived projects.
                    </TableCell>
                  </TableRow>
                ) : projects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="px-6 py-4 font-medium">
                      {isOwner ? (
                        <Link href={`/dashboard/projects/${p.id}`} className="hover:underline underline-offset-4">{p.name}</Link>
                      ) : (
                        <span>{p.name}</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-muted-foreground">
                      <div>{p.clientName || "—"}</div>
                      {p.phone && <div className="text-xs text-muted-foreground">{p.phone}</div>}
                    </TableCell>
                    {isOwner && <TableCell className="px-6 py-4 text-muted-foreground">{p.ownerName || "—"}</TableCell>}
                    {isOwner && <TableCell className="px-6 py-4"><Badge variant="secondary" className="border-0">{p.paymentStatus}</Badge></TableCell>}
                    <TableCell className="px-6 py-4 text-muted-foreground">{fmtDate(p.completedAt)}</TableCell>
                    <TableCell className="px-6 py-4 text-muted-foreground">{fmtDate(p.archivedAt)}</TableCell>
                    {isOwner && (
                      <TableCell className="px-6 py-4 text-right">
                        <Button variant="outline" size="sm" onClick={() => restore(p.id)}>
                          <ArchiveRestore className="mr-2 h-4 w-4" /> Restore
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
