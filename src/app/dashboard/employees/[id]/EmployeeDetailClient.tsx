"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Calendar,
  User,
  Clock,
  AlertCircle,
  Briefcase,
  TrendingUp,
  Target,
} from "lucide-react";
import { cn, calculateWorkHours, formatTime } from "@/lib/utils";
import { toast } from "sonner";
import { LogIn, LogOut } from "lucide-react";

type Attendance = {
  id: string;
  date: string | Date;
  punchIn: string | Date | null;
  punchOut: string | Date | null;
  status: "PRESENT" | "LATE" | "ABSENT" | "HALF_DAY" | "ON_LEAVE";
  notes: string | null;
};

type Task = {
  id: string;
  name: string;
  status: "TODO" | "IN_PROGRESS" | "IN_MEETING" | "IN_REVIEW" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | Date | null;
  percentComplete: number;
  updatedAt: string | Date;
  projectId: string;
  project: { id: string; name: string };
};

type Employee = {
  id: string;
  name: string;
  email: string;
  employeeId: string | null;
  department: string | null;
  position: string | null;
  phone: string | null;
  address: string | null;
  hireDate: string | Date | null;
  isActive: boolean;
  createdAt: string | Date;
  projectAssignments: { project: { id: string; name: string; stage: string; clientName: string | null } }[];
  taskAssignments: { task: Task }[];
  attendances: Attendance[];
};

const statusStyles: Record<string, string> = {
  PRESENT: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  LATE: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  ABSENT: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  HALF_DAY: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  ON_LEAVE: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

const taskStatusLabel: Record<string, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  IN_MEETING: "In meeting",
  IN_REVIEW: "In review",
  COMPLETED: "Completed",
};

const priorityStyles: Record<string, string> = {
  LOW: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  MEDIUM: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  URGENT: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return format(dt, "MMM d, yyyy");
}

function StatCard({ label, value, hint, icon: Icon, valueClassName }: { label: string; value: string; hint: string; icon: any; valueClassName?: string }) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className={cn("text-3xl font-semibold tracking-tight", valueClassName)}>{value}</p>
          </div>
          <div className="rounded-lg border bg-muted/40 p-2.5 text-muted-foreground">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-1">
      <div className="mt-0.5 rounded-md bg-muted/50 p-1.5 text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-sm font-medium break-words">{value}</p>
      </div>
    </div>
  );
}

export default function EmployeeDetailClient({
  employee,
  monthAttendances,
  backHref,
  title,
  todayAttendance,
  canPunch,
}: {
  employee: Employee;
  monthAttendances: Attendance[];
  backHref?: string;
  title?: string;
  todayAttendance?: Attendance | null;
  canPunch?: boolean;
}) {
  const router = useRouter();
  const [punching, setPunching] = useState<"in" | "out" | null>(null);

  const handlePunch = async (type: "in" | "out") => {
    setPunching(type);
    try {
      const endpoint = type === "in" ? "punch-in" : "punch-out";
      const res = await fetch(`/api/attendance/${endpoint}`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to punch " + type);
        return;
      }
      toast.success(type === "in" ? "Punched in" : "Punched out");
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setPunching(null);
    }
  };
  const tasks = employee.taskAssignments.map((a) => a.task);

  const attendanceStats = useMemo(() => {
    const stats = { present: 0, late: 0, absent: 0, halfDay: 0, onLeave: 0, hours: 0 };
    for (const a of monthAttendances) {
      if (a.status === "PRESENT") stats.present++;
      else if (a.status === "LATE") stats.late++;
      else if (a.status === "ABSENT") stats.absent++;
      else if (a.status === "HALF_DAY") stats.halfDay++;
      else if (a.status === "ON_LEAVE") stats.onLeave++;
      if (a.punchIn && a.punchOut) stats.hours += calculateWorkHours(new Date(a.punchIn), new Date(a.punchOut));
    }
    const workingDays = stats.present + stats.late + stats.absent + stats.halfDay;
    const attendanceRate = workingDays > 0 ? Math.round(((stats.present + stats.late + stats.halfDay * 0.5) / workingDays) * 100) : 0;
    return { ...stats, workingDays, attendanceRate };
  }, [monthAttendances]);

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS" || t.status === "IN_MEETING" || t.status === "IN_REVIEW").length;
    const todo = tasks.filter((t) => t.status === "TODO").length;
    const now = new Date();
    const overdue = tasks.filter((t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "COMPLETED").length;
    const avgProgress = total > 0 ? Math.round(tasks.reduce((s, t) => s + (t.percentComplete || 0), 0) / total) : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, todo, overdue, avgProgress, completionRate };
  }, [tasks]);

  const recentTasks = [...tasks]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          {backHref ? (
            <Button variant="outline" size="icon" onClick={() => router.push(backHref)} className="mt-1 shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : null}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-tight">{title || employee.name}</h1>
              <Badge variant="secondary" className={cn("border-0 px-2.5 py-1", employee.isActive ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : "bg-muted text-muted-foreground")}>
                {employee.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {employee.position || "Employee"}{employee.department ? ` · ${employee.department}` : ""}{employee.employeeId ? ` · ${employee.employeeId}` : ""}
            </p>
          </div>
        </div>
        {backHref ? <Button variant="outline" onClick={() => router.push(backHref)}>Back to employees</Button> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Attendance rate" value={`${attendanceStats.attendanceRate}%`} hint={`This month · ${attendanceStats.workingDays} recorded day${attendanceStats.workingDays === 1 ? "" : "s"}`} icon={TrendingUp} />
        <StatCard label="Hours logged" value={`${attendanceStats.hours.toFixed(1)}h`} hint="This month · from punch in/out" icon={Clock} />
        <StatCard label="Task completion" value={`${taskStats.completionRate}%`} hint={`${taskStats.completed} of ${taskStats.total} tasks completed`} icon={Target} />
        <StatCard label="Overdue tasks" value={String(taskStats.overdue)} hint={`Average progress ${taskStats.avgProgress}%`} icon={AlertCircle} valueClassName={taskStats.overdue > 0 ? "text-red-600" : undefined} />
      </div>

      {canPunch && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Today&apos;s attendance</CardTitle>
                <CardDescription className="mt-1">Punch in when you start and punch out when you&apos;re done.</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => handlePunch("in")}
                  disabled={!!punching || !!todayAttendance?.punchIn}
                >
                  <LogIn className="mr-2 h-4 w-4" />
                  {punching === "in" ? "Punching in..." : todayAttendance?.punchIn ? "Punched in" : "Punch in"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handlePunch("out")}
                  disabled={!!punching || !todayAttendance?.punchIn || !!todayAttendance?.punchOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {punching === "out" ? "Punching out..." : todayAttendance?.punchOut ? "Punched out" : "Punch out"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Punch in</p>
                <p className="mt-1 text-sm font-medium">{todayAttendance?.punchIn ? formatTime(todayAttendance.punchIn) : "—"}</p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Punch out</p>
                <p className="mt-1 text-sm font-medium">{todayAttendance?.punchOut ? formatTime(todayAttendance.punchOut) : "—"}</p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Work hours</p>
                <p className="mt-1 text-sm font-medium">{todayAttendance?.punchIn && todayAttendance?.punchOut ? calculateWorkHours(todayAttendance.punchIn, todayAttendance.punchOut) : todayAttendance?.punchIn ? "In progress" : "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <CardTitle className="text-base font-semibold">Employee details</CardTitle>
            <CardDescription className="mt-1">Profile and contact information.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 sm:p-8">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <DetailRow icon={User} label="Employee ID" value={employee.employeeId || "—"} />
              <DetailRow icon={Briefcase} label="Position" value={employee.position || "—"} />
              <DetailRow icon={Building2} label="Department" value={employee.department || "—"} />
              <DetailRow icon={Calendar} label="Hire date" value={fmtDate(employee.hireDate)} />
              <DetailRow icon={Mail} label="Email" value={employee.email} />
              <DetailRow icon={Phone} label="Phone" value={employee.phone || "—"} />
            </div>
            <Separator className="my-8" />
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address</p>
              <p className="text-sm leading-6 text-foreground">{employee.address || "—"}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <CardTitle className="text-base font-semibold">Attendance (this month)</CardTitle>
            <CardDescription className="mt-1">Summary and recent attendance records.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: "Present", value: attendanceStats.present, className: "text-green-600" },
                { label: "Late", value: attendanceStats.late, className: "text-yellow-600" },
                { label: "Absent", value: attendanceStats.absent, className: "text-red-600" },
                { label: "Half day", value: attendanceStats.halfDay, className: "text-blue-600" },
                { label: "On leave", value: attendanceStats.onLeave, className: "text-purple-600" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border bg-muted/20 px-4 py-4">
                  <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                  <p className={cn("mt-2 text-2xl font-semibold tracking-tight", item.className)}>{item.value}</p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="px-4">Date</TableHead>
                    <TableHead className="px-4">Status</TableHead>
                    <TableHead className="px-4">Punch in</TableHead>
                    <TableHead className="px-4">Punch out</TableHead>
                    <TableHead className="px-4 text-right">Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthAttendances.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">No attendance records this month.</TableCell></TableRow>
                  ) : monthAttendances.slice(0, 8).map((a) => {
                    const hours = a.punchIn && a.punchOut ? calculateWorkHours(new Date(a.punchIn), new Date(a.punchOut)) : null;
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="px-4 py-3 font-medium">{fmtDate(a.date)}</TableCell>
                        <TableCell className="px-4 py-3"><Badge variant="secondary" className={cn("border-0", statusStyles[a.status])}>{a.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{a.punchIn ? formatTime(new Date(a.punchIn)) : "—"}</TableCell>
                        <TableCell className="px-4 py-3 text-muted-foreground">{a.punchOut ? formatTime(new Date(a.punchOut)) : "—"}</TableCell>
                        <TableCell className="px-4 py-3 text-right font-medium">{hours !== null ? `${hours.toFixed(1)}h` : "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <CardTitle className="text-base font-semibold">Task performance</CardTitle>
            <CardDescription className="mt-1">Assigned task breakdown and progress.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Total assigned", value: taskStats.total, className: "" },
                { label: "Completed", value: taskStats.completed, className: "text-green-600" },
                { label: "In progress", value: taskStats.inProgress, className: "text-blue-600" },
                { label: "To do", value: taskStats.todo, className: "" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border bg-muted/20 px-4 py-4">
                  <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                  <p className={cn("mt-2 text-2xl font-semibold tracking-tight", item.className)}>{item.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Average progress</span>
                  <span className="font-medium">{taskStats.avgProgress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${taskStats.avgProgress}%` }} />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Completion rate</span>
                  <span className="font-medium">{taskStats.completionRate}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${taskStats.completionRate}%` }} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b px-6 py-5">
            <CardTitle className="text-base font-semibold">Assigned projects</CardTitle>
            <CardDescription className="mt-1">Projects this employee is assigned to.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="px-6">Project</TableHead>
                    <TableHead className="px-6">Client</TableHead>
                    <TableHead className="px-6">Stage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employee.projectAssignments.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="px-6 py-10 text-center text-sm text-muted-foreground">No project assignments.</TableCell></TableRow>
                  ) : employee.projectAssignments.map((a) => (
                    <TableRow key={a.project.id} className="cursor-pointer hover:bg-muted/40" onClick={() => router.push(`/dashboard/projects/${a.project.id}`)}>
                      <TableCell className="px-6 py-4 font-medium">{a.project.name}</TableCell>
                      <TableCell className="px-6 py-4 text-muted-foreground">{a.project.clientName || "—"}</TableCell>
                      <TableCell className="px-6 py-4"><Badge variant="secondary" className="border-0">{a.project.stage.replace(/_/g, " ")}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6 py-5">
          <CardTitle className="text-base font-semibold">Recent tasks</CardTitle>
          <CardDescription className="mt-1">Latest assigned tasks and their progress.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="px-6">Task</TableHead>
                  <TableHead className="px-6">Project</TableHead>
                  <TableHead className="px-6">Status</TableHead>
                  <TableHead className="px-6">Priority</TableHead>
                  <TableHead className="px-6">Due</TableHead>
                  <TableHead className="px-6 text-right">Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTasks.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="px-6 py-10 text-center text-sm text-muted-foreground">No assigned tasks.</TableCell></TableRow>
                ) : recentTasks.map((task) => {
                  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "COMPLETED";
                  return (
                    <TableRow key={task.id} className="cursor-pointer hover:bg-muted/40" onClick={() => router.push(`/dashboard/projects/${task.projectId}/tasks/${task.id}`)}>
                      <TableCell className="px-6 py-4 font-medium">{task.name}</TableCell>
                      <TableCell className="px-6 py-4 text-muted-foreground">{task.project.name}</TableCell>
                      <TableCell className="px-6 py-4"><Badge variant="secondary" className="border-0">{taskStatusLabel[task.status] || task.status}</Badge></TableCell>
                      <TableCell className="px-6 py-4"><Badge variant="secondary" className={cn("border-0", priorityStyles[task.priority])}>{task.priority}</Badge></TableCell>
                      <TableCell className={cn("px-6 py-4 text-muted-foreground", overdue && "text-red-600 font-medium")}>{fmtDate(task.dueDate)}</TableCell>
                      <TableCell className="px-6 py-4 text-right font-medium">{task.percentComplete}%</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
