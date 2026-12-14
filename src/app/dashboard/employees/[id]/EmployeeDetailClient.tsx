"use client";

import Link from "next/link";
import { useMemo } from "react";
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
  CheckCircle2,
  AlertCircle,
  XCircle,
  Briefcase,
  ListTodo,
  TrendingUp,
  Target,
} from "lucide-react";
import { cn, calculateWorkHours, formatTime } from "@/lib/utils";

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

export default function EmployeeDetailClient({
  employee,
  monthAttendances,
}: {
  employee: Employee;
  monthAttendances: Attendance[];
}) {
  const router = useRouter();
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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/employees")} className="mt-0.5 shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{employee.name}</h1>
              <Badge variant={employee.isActive ? "default" : "secondary"} className={employee.isActive ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : ""}>
                {employee.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{employee.position || "Employee"}{employee.department ? ` · ${employee.department}` : ""}</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => router.push("/dashboard/employees")}>Back to employees</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Attendance rate</p>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{attendanceStats.attendanceRate}%</p>
            <p className="mt-1 text-xs text-muted-foreground">This month ({attendanceStats.workingDays} recorded days)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Hours logged</p>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{attendanceStats.hours.toFixed(1)}h</p>
            <p className="mt-1 text-xs text-muted-foreground">This month (punch in/out)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Task completion</p>
              <Target className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{taskStats.completionRate}%</p>
            <p className="mt-1 text-xs text-muted-foreground">{taskStats.completed} of {taskStats.total} tasks completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Overdue tasks</p>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className={cn("mt-2 text-2xl font-semibold", taskStats.overdue > 0 && "text-red-600")}>{taskStats.overdue}</p>
            <p className="mt-1 text-xs text-muted-foreground">Avg progress {taskStats.avgProgress}%</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Employee details</CardTitle>
            <CardDescription>Profile and contact information.</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3"><User className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Employee ID</p><p className="font-medium">{employee.employeeId || "—"}</p></div></div>
            <div className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Email</p><p className="font-medium break-all">{employee.email}</p></div></div>
            <div className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Phone</p><p className="font-medium">{employee.phone || "—"}</p></div></div>
            <div className="flex items-start gap-3"><Building2 className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Department</p><p className="font-medium">{employee.department || "—"}</p></div></div>
            <div className="flex items-start gap-3"><Briefcase className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Position</p><p className="font-medium">{employee.position || "—"}</p></div></div>
            <div className="flex items-start gap-3"><Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground">Hire date</p><p className="font-medium">{fmtDate(employee.hireDate)}</p></div></div>
            <Separator />
            <div><p className="text-muted-foreground">Address</p><p className="mt-1 font-medium">{employee.address || "—"}</p></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Attendance (this month)</CardTitle>
            <CardDescription>Summary and recent records.</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Present</p><p className="mt-1 text-lg font-semibold text-green-600">{attendanceStats.present}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Late</p><p className="mt-1 text-lg font-semibold text-yellow-600">{attendanceStats.late}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Absent</p><p className="mt-1 text-lg font-semibold text-red-600">{attendanceStats.absent}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Half day</p><p className="mt-1 text-lg font-semibold text-blue-600">{attendanceStats.halfDay}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">On leave</p><p className="mt-1 text-lg font-semibold text-purple-600">{attendanceStats.onLeave}</p></div>
            </div>

            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Punch in</TableHead>
                    <TableHead>Punch out</TableHead>
                    <TableHead>Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthAttendances.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No attendance records this month.</TableCell></TableRow>
                  ) : monthAttendances.slice(0, 8).map((a) => {
                    const hours = a.punchIn && a.punchOut ? calculateWorkHours(new Date(a.punchIn), new Date(a.punchOut)) : null;
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{fmtDate(a.date)}</TableCell>
                        <TableCell><Badge variant="secondary" className={cn("border-0", statusStyles[a.status])}>{a.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell>{a.punchIn ? formatTime(new Date(a.punchIn)) : "—"}</TableCell>
                        <TableCell>{a.punchOut ? formatTime(new Date(a.punchOut)) : "—"}</TableCell>
                        <TableCell>{hours !== null ? `${hours.toFixed(1)}h` : "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Task performance</CardTitle>
            <CardDescription>Assigned task breakdown.</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Total assigned</p><p className="mt-1 text-lg font-semibold">{taskStats.total}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Completed</p><p className="mt-1 text-lg font-semibold text-green-600">{taskStats.completed}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">In progress</p><p className="mt-1 text-lg font-semibold text-blue-600">{taskStats.inProgress}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">To do</p><p className="mt-1 text-lg font-semibold">{taskStats.todo}</p></div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Average progress</span>
                <span className="font-medium">{taskStats.avgProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${taskStats.avgProgress}%` }} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Completion rate</span>
                <span className="font-medium">{taskStats.completionRate}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${taskStats.completionRate}%` }} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Assigned projects</CardTitle>
            <CardDescription>Projects this employee is assigned to.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Stage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employee.projectAssignments.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No project assignments.</TableCell></TableRow>
                ) : employee.projectAssignments.map((a) => (
                  <TableRow key={a.project.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/projects/${a.project.id}`)}>
                    <TableCell className="font-medium">{a.project.name}</TableCell>
                    <TableCell className="text-muted-foreground">{a.project.clientName || "—"}</TableCell>
                    <TableCell><Badge variant="secondary">{a.project.stage.replace(/_/g, " ")}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base">Recent tasks</CardTitle>
          <CardDescription>Latest assigned tasks and their progress.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Progress</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentTasks.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No assigned tasks.</TableCell></TableRow>
              ) : recentTasks.map((task) => {
                const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "COMPLETED";
                return (
                  <TableRow key={task.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/projects/${task.projectId}/tasks/${task.id}`)}>
                    <TableCell className="font-medium">{task.name}</TableCell>
                    <TableCell className="text-muted-foreground">{task.project.name}</TableCell>
                    <TableCell><Badge variant="secondary">{taskStatusLabel[task.status] || task.status}</Badge></TableCell>
                    <TableCell><Badge variant="secondary" className={cn("border-0", priorityStyles[task.priority])}>{task.priority}</Badge></TableCell>
                    <TableCell className={cn(overdue && "text-red-600 font-medium")}>{fmtDate(task.dueDate)}</TableCell>
                    <TableCell className="text-right">{task.percentComplete}%</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
