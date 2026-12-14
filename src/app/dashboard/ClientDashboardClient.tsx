"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Session } from "next-auth";

type Project = {
  id: string;
  name: string;
  clientName: string | null;
  phone: string | null;
  stage: string;
  deliverables: { id: string; name: string; totalPromised: number; doneTillDate: number }[];
  updates: { id: string; title: string; body: string | null; createdAt: string | Date; createdByName: string | null }[];
  tasks: { id: string; name: string; status: string; priority: string; dueDate: string | Date | null; percentComplete: number }[];
};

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
              <Badge variant="secondary" className="border-0 w-fit">{project.stage.replace(/_/g, " ")}</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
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
              <h3 className="text-sm font-semibold">Tasks</h3>
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="px-4">Task</TableHead>
                      <TableHead className="px-4">Status</TableHead>
                      <TableHead className="px-4">Priority</TableHead>
                      <TableHead className="px-4">Due</TableHead>
                      <TableHead className="px-4 text-right">Progress</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.tasks.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="px-4 py-6 text-center text-sm text-muted-foreground">No tasks yet.</TableCell></TableRow>
                    ) : project.tasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell className="px-4 py-3 font-medium">{task.name}</TableCell>
                        <TableCell className="px-4 py-3"><Badge variant="secondary" className="border-0">{task.status.replace(/_/g, " ")}</Badge></TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{task.priority}</TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{fmt(task.dueDate)}</TableCell>
                        <TableCell className="px-4 py-3 text-right">{task.percentComplete}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
