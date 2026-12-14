"use client";

import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  MinusCircle,
  Calendar,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";
import { toast } from "sonner";
import type { Session } from "next-auth";

interface TeamAttendanceClientProps {
  session: Session;
  employees: Array<{
    id: string;
    name: string;
    email: string;
    employeeId: string | null;
    department: string | null;
    position: string | null;
    attendances: Array<{
      id: string;
      date: Date;
      punchIn: Date | null;
      punchOut: Date | null;
      status: string;
      notes: string | null;
    }>;
  }>;
  currentMonth: Date | string;
  prevMonth: string;
  nextMonth: string;
}

const statusStyles: Record<string, string> = {
  PRESENT: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  LATE: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  ABSENT: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  HALF_DAY: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  ON_LEAVE: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

const statusLabels: Record<string, string> = {
  PRESENT: "Present",
  LATE: "Late",
  ABSENT: "Absent",
  HALF_DAY: "Half Day",
  ON_LEAVE: "On Leave",
};

const COLORS = {
  PRESENT: "#22c55e",
  LATE: "#eab308",
  ABSENT: "#ef4444",
  HALF_DAY: "#3b82f6",
  ON_LEAVE: "#a855f7",
};

export default function TeamAttendanceClient({
  session,
  employees,
  currentMonth: currentMonthRaw,
  prevMonth,
  nextMonth,
}: TeamAttendanceClientProps) {
  const currentMonth = useMemo(() => new Date(currentMonthRaw as any), [currentMonthRaw]);
  const [viewMode, setViewMode] = useState<"table" | "charts" | "calendar">("table");

  // Aggregated stats
  const totalStats = useMemo(() => {
    const stats = {
      present: 0,
      late: 0,
      absent: 0,
      halfDay: 0,
      onLeave: 0,
      totalEmployees: employees.length,
      totalHours: 0,
    };

    employees.forEach((emp) => {
      emp.attendances.forEach((att) => {
        if (att.status === "PRESENT") stats.present++;
        else if (att.status === "LATE") stats.late++;
        else if (att.status === "ABSENT") stats.absent++;
        else if (att.status === "HALF_DAY") stats.halfDay++;
        else if (att.status === "ON_LEAVE") stats.onLeave++;

        if (att.punchIn && att.punchOut) {
          stats.totalHours += calculateWorkHours(att.punchIn, att.punchOut);
        }
      });
    });

    return stats;
  }, [employees]);

  const toDateKey = (d: Date | string) => {
    const dt = new Date(d);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  };

  // Chart data - daily attendance counts
  const chartData = useMemo(() => {
    const days = eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });

    return days.map((day) => {
      const key = format(day, "yyyy-MM-dd");
      const dayAttendances = employees.flatMap((e) =>
        e.attendances.filter((a) => toDateKey(a.date) === key)
      );

      const counts = {
        date: format(day, "MMM d"),
        PRESENT: 0,
        LATE: 0,
        ABSENT: 0,
        HALF_DAY: 0,
        ON_LEAVE: 0,
      };

      dayAttendances.forEach((a) => {
        if (counts[a.status as keyof typeof counts] !== undefined) {
          counts[a.status as keyof typeof counts]++;
        }
      });

      return counts;
    });
  }, [employees, currentMonth]);

  // Employee summary for table
  const employeeSummaries = useMemo(() => {
    return employees.map((emp) => {
      const stats = {
        present: 0,
        late: 0,
        absent: 0,
        halfDay: 0,
        onLeave: 0,
        totalHours: 0,
      };

      emp.attendances.forEach((att) => {
        if (att.status === "PRESENT") stats.present++;
        else if (att.status === "LATE") stats.late++;
        else if (att.status === "ABSENT") stats.absent++;
        else if (att.status === "HALF_DAY") stats.halfDay++;
        else if (att.status === "ON_LEAVE") stats.onLeave++;

        if (att.punchIn && att.punchOut) {
          stats.totalHours += calculateWorkHours(att.punchIn, att.punchOut);
        }
      });

      return {
        ...emp,
        stats,
      };
    });
  }, [employees]);

  const StatusDot = ({ status }: { status: string }) => (
    <span
      title={statusLabels[status] || status}
      className={cn(
        "mx-auto block h-2.5 w-2.5 rounded-full",
        (COLORS as any)[status] ? "" : "bg-gray-300"
      )}
      style={(COLORS as any)[status] ? { backgroundColor: (COLORS as any)[status] } : undefined}
    />
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-7 w-7 text-muted-foreground" />
            Team Attendance
          </h1>
          <p className="text-muted-foreground mt-1">
            Team overview for{" "}
            <span className="font-medium">{format(currentMonth, "MMMM yyyy")}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/team-attendance?month=${prevMonth}`}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prev
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/team-attendance?month=${nextMonth}`}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
          <Button variant="outline" size="sm" className="hidden sm:flex">
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary strip — single card, not six identical cards */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Total employees</p>
              <p className="text-2xl font-bold">{totalStats.totalEmployees}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Hours logged</p>
              <p className="text-2xl font-bold font-mono">{totalStats.totalHours.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Present days</p>
              <p className="text-2xl font-bold text-green-600">{totalStats.present}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Absent days</p>
              <p className="text-2xl font-bold text-red-600">{totalStats.absent}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle className="h-3 w-3 text-green-600 shrink-0" />
            <span>{totalStats.present} present</span>
            <AlertCircle className="h-3 w-3 text-yellow-600 shrink-0" />
            <span>{totalStats.late} late</span>
            <MinusCircle className="h-3 w-3 text-red-600 shrink-0" />
            <span>{totalStats.absent} absent</span>
            <Clock className="h-3 w-3 text-blue-600 shrink-0" />
            <span>{totalStats.halfDay} half day</span>
            <Calendar className="h-3 w-3 text-purple-600 shrink-0" />
            <span>{totalStats.onLeave} on leave</span>
          </div>
        </CardContent>
      </Card>

      {/* View Tabs */}
      <div className="flex gap-1 border-b border-background">
        {(["table", "charts", "calendar"] as const).map((mode) => (
          <Button
            key={mode}
            variant={viewMode === mode ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode(mode)}
            className="rounded-none border-b-2 border-transparent hover:border-transparent"
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </Button>
        ))}
      </div>

      {/* Table View */}
      {viewMode === "table" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Employee Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto px-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-48">Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                    <TableHead className="text-center">Late</TableHead>
                    <TableHead className="text-center">Absent</TableHead>
                    <TableHead className="text-center">Half Day</TableHead>
                    <TableHead className="text-center">On Leave</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employeeSummaries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No employees found
                      </TableCell>
                    </TableRow>
                  ) : (
                    employeeSummaries.map((emp) => (
                      <TableRow key={emp.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <span className="text-sm font-medium text-primary">
                                {emp.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p>{emp.name}</p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {emp.employeeId || "No ID"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {emp.department || "-"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-400">
                            {emp.stats.present}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400">
                            {emp.stats.late}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="text-red-700 bg-red-100 dark:bg-red-900/30 dark:text-red-400">
                            {emp.stats.absent}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="text-blue-700 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400">
                            {emp.stats.halfDay}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="text-purple-700 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400">
                            {emp.stats.onLeave}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {emp.stats.totalHours.toFixed(1)}h
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts View */}
      {viewMode === "charts" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daily Attendance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip
                      formatter={(value: number) => [value, "employees"]}
                      labelFormatter={(label) => format(new Date(`${label}, ${currentMonth.getFullYear()}`), "PPP")}
                    />
                    <Bar dataKey="PRESENT" fill={COLORS.PRESENT} name="Present" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="LATE" fill={COLORS.LATE} name="Late" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ABSENT" fill={COLORS.ABSENT} name="Absent" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="HALF_DAY" fill={COLORS.HALF_DAY} name="Half Day" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ON_LEAVE" fill={COLORS.ON_LEAVE} name="On Leave" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Top Employees by Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={employeeSummaries
                      .sort((a, b) => b.stats.totalHours - a.stats.totalHours)
                      .slice(0, 10)
                      .map((e) => ({
                        name: e.name.length > 15 ? e.name.slice(0, 15) + "…" : e.name,
                        hours: e.stats.totalHours,
                      }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip formatter={(value: number) => [value.toFixed(1), "hours"]} />
                    <Bar dataKey="hours" fill={COLORS.PRESENT} name="Hours" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Calendar View */}
      {viewMode === "calendar" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Team Calendar View</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto px-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-center text-xs text-muted-foreground uppercase tracking-wider">
                    <th className="py-3 w-40">Employee</th>
                    {eachDayOfInterval({
                      start: startOfWeek(startOfMonth(currentMonth)),
                      end: endOfWeek(endOfMonth(currentMonth)),
                    })
                      .filter((d) => d.getMonth() === currentMonth.getMonth())
                      .slice(0, 31)
                      .map((day) => (
                        <th key={day.toISOString()} className="py-3 w-10">
                          {day.getDate()}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {employees.slice(0, 20).map((emp) => (
                    <tr key={emp.id}>
                      <td className="py-3 px-2 text-left font-medium w-40 truncate">{emp.name}</td>
                      {eachDayOfInterval({
                        start: startOfWeek(startOfMonth(currentMonth)),
                        end: endOfWeek(endOfMonth(currentMonth)),
                      })
                        .filter((d) => d.getMonth() === currentMonth.getMonth())
                        .slice(0, 31)
                        .map((day) => {
                          const key = format(day, "yyyy-MM-dd");
                          const record = emp.attendances.find(
                            (a) => toDateKey(a.date) === key
                          );
                          return (
                            <td key={day.toISOString()} className="py-2 px-1">
                              {record && (
                                <StatusDot status={record.status} />
                              )}
                            </td>
                          );
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground mt-4 text-center">
              Showing first 20 employees. Each dot represents attendance status for that day.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
