"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Session } from "next-auth";

type Task = { id: string; name: string; status: string; priority: string; dueDate: string | Date | null; percentComplete: number };
type Project = {
  id: string;
  name: string;
  clientName: string | null;
  phone: string | null;
  stage: string;
  deliverables: { id: string; name: string; totalPromised: number; doneTillDate: number }[];
  updates: { id: string; title: string; body: string | null; createdAt: string | Date; createdByName: string | null }[];
  tasks: Task[];
  assignments?: { user: { id: string; name: string; email: string; phone: string | null; role: string } }[];
};

const STAGES = [
  { key: "TODO", label: "Todo" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "IN_MEETING", label: "In Meeting" },
  { key: "IN_REVIEW", label: "In Review" },
  { key: "COMPLETED", label: "Completed" },
] as const;

function fmt(d: string | Date | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function ClientDashboardClient({ session, projects }: { session: Session; projects: Project[] }) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome, {session.user.name?.split(" ")[0] || "Client"}</h1>
        <p className="text-sm text-muted-foreground">Your projects, deliverables, tasks, and updates.</p>
      </div>

      {projects.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No projects assigned yet.</CardContent></Card>
      ) : projects.map((project) => (
        <Card key={project.id} className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">
                  <Link href={`/dashboard/projects/${project.id}`} className="hover:underline underline-offset-4">{project.name}</Link>
                </CardTitle>
                <CardDescription className="mt-1">
                  {project.clientName || "No contact"}{project.phone ? ` · ${project.phone}` : ""}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="border-0 w-fit">{project.stage.replace(/_/g, " ")}</Badge>
                <Link href={`/dashboard/projects/${project.id}/comments`} className="inline-flex h-8 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent">Comments</Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Your team</h3>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {(project.assignments || []).filter((a) => a.user.role !== "CLIENT").length === 0 ? (
                  <p className="text-sm text-muted-foreground">No team members assigned yet.</p>
                ) : (project.assignments || []).filter((a) => a.user.role !== "CLIENT").map((a) => (
                  <div key={a.user.id} className="rounded-xl border p-4">
                    <p className="font-medium text-sm">{a.user.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{a.user.email}</p>
                    {a.user.phone && <p className="mt-1 text-xs text-muted-foreground">{a.user.phone}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Deliverables</h3>
                <div className="overflow-x-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="px-4">Name</TableHead>
                        <TableHead className="px-4 text-right">Promised</TableHead>
                        <TableHead className="px-4 text-right">Done</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {project.deliverables.length === 0 ? (
                        <TableRow><TableCell colSpan={3} className="px-4 py-6 text-center text-sm text-muted-foreground">No deliverables yet.</TableCell></TableRow>
                      ) : project.deliverables.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="px-4 py-3 font-medium">{d.name}</TableCell>
                          <TableCell className="px-4 py-3 text-right">{d.totalPromised}</TableCell>
                          <TableCell className="px-4 py-3 text-right">{d.doneTillDate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Updates</h3>
                <div className="space-y-3">
                  {project.updates.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">No updates yet.</p>
                  ) : project.updates.slice(0, 4).map((u) => (
                    <div key={u.id} className="rounded-xl border p-4">
                      <p className="font-medium text-sm">{u.title}</p>
                      {u.body && <p className="mt-1 text-sm text-muted-foreground">{u.body}</p>}
                      <p className="mt-2 text-xs text-muted-foreground">{fmt(u.createdAt)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">Tasks</h3>
                <span className="text-xs text-muted-foreground">{project.tasks.length} task{project.tasks.length === 1 ? "" : "s"}</span>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="grid min-w-[900px] grid-cols-5 gap-3">
                  {STAGES.map((stage) => {
                    const items = project.tasks.filter((t) => t.status === stage.key);
                    return (
                      <div key={stage.key} className="rounded-xl border bg-muted/20 p-3 min-h-[140px]">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{stage.label}</p>
                          <span className="text-xs text-muted-foreground">{items.length}</span>
                        </div>
                        <div className="space-y-2">
                          {items.length === 0 ? (
                            <p className="text-xs text-muted-foreground px-1 py-2">No tasks</p>
                          ) : items.map((task) => (
                            <div key={task.id} className="rounded-lg border bg-background p-3 shadow-sm">
                              <p className="text-sm font-medium leading-snug">{task.name}</p>
                              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                <span>{task.priority}</span>
                                <span>{task.percentComplete}%</span>
                              </div>
                              {task.dueDate && <p className="mt-1 text-[11px] text-muted-foreground">Due {fmt(task.dueDate)}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
