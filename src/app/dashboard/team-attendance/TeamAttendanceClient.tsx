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
  LineChart,
  Line,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Users, Clock, CheckCircle, AlertCircle, MinusCircle, Calendar, Download, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";

interface TeamAttendanceClientProps {
  session: {
    user: {
      id: string;
      name: string;
      email: string;
      role: "OWNER" | "EMPLOYEE";
      employeeId?: string;
    };
  };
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
  currentMonth: Date;
  prevMonth: string;
  nextMonth: string;
}

const statusStyles = {
  PRESENT: "bg-green-100 text-green-800",
  LATE: "bg-yellow-100 text-yellow-800",
  ABSENT: "bg-red-100 text-red-800",
  HALF_DAY: "bg-blue-100 text-blue-800",
  ON_LEAVE: "bg-purple-100 text-purple-800",
};

const getDayLabel = (date: Date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.getTime() === today.getTime()) return "Today";
  if (date.getTime() === yesterday.getTime()) return "Yesterday";
  return format(date, "EEEE");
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
  currentMonth,
  prevMonth,
  nextMonth,
}: TeamAttendanceClientProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "calendar" | "charts">("table");

  // Compute aggregated stats
  const totalStats = useMemo(() => {
    const stats = {
      present: 0,
      late: 0,
      absent: 0,
      halfDay: 0,
      onLeave: 0,
      totalEmployees: employees.length,
    };

    employees.forEach((emp) => {
      emp.attendances.forEach((att) => {
        if (att.status === "PRESENT") stats.present++;
        else if (att.status === "LATE") stats.late++;
        else if (att.status === "ABSENT") stats.absent++;
        else if (att.status === "HALF_DAY") stats.halfDay++;
        else if (att.status === "ON_LEAVE") stats.onLeave++;
      });
    });

    return stats;
  }, [employees]);

  // Chart data - daily attendance counts
  const chartData = useMemo(() => {
    const days = eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });

    return days.map((day) => {
      const dayAttendances = employees.flatMap((e) =>
        e.attendances.filter((a) => format(new Date(a.date), "yyyy-MM-dd") === format(day, "yyyy-MM-dd"))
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

  return (
    <div className="flex-1 p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-8 w-8" />
            Team Attendance
          </h1>
          <p className="text-muted-foreground mt-1">Overview of team attendance for {format(currentMonth, "MMMM yyyy")}</p>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Employees</p>
                <p className="text-2xl font-bold">{totalStats.totalEmployees}</p>
              </div>
              <Users className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Present</p>
                <p className="text-2xl font-bold text-green-600">{totalStats.present}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Late</p>
                <p className="text-2xl font-bold text-yellow-600">{totalStats.late}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Absent</p>
                <p className="text-2xl font-bold text-red-600">{totalStats.absent}</p>
              </div>
              <MinusCircle className="h-8 w-8 text-red-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Half Day</p>
                <p className="text-2xl font-bold text-blue-600">{totalStats.halfDay}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">On Leave</p>
                <p className="text-2xl font-bold text-purple-600">{totalStats.onLeave}</p>
              </div>
              <Calendar className="h-8 w-8 text-purple-600/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 mb-6 border-b">
        {(["table", "charts", "calendar"] as const).map((mode) => (
          <Button
            key={mode}
            variant={viewMode === mode ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode(mode)}
            className="rounded-none border-b-2 border-primary -mb-px"
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </Button>
        ))}
      </div>

      {/* Table View */}
      {viewMode === "table" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Employee Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-center">Present</TableHead>
                  <TableHead className="text-center">Late</TableHead>
                  <TableHead className="text-center">Absent</TableHead>
                  <TableHead className="text-center">Half Day</TableHead>
                  <TableHead className="text-center">On Leave</TableHead>
                  <TableHead className="text-right">Total Hours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeSummaries.map((emp) => (
                  <TableRow key={emp.id} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {emp.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p>{emp.name}</p>
                          <p className="text-xs text-muted-foreground">{emp.employeeId || "No ID"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{emp.department || "-"}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-green-700 bg-green-100">
                        {emp.stats.present}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-yellow-700 bg-yellow-100">
                        {emp.stats.late}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-red-700 bg-red-100">
                        {emp.stats.absent}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-blue-700 bg-blue-100">
                        {emp.stats.halfDay}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-purple-700 bg-purple-100">
                        {emp.stats.onLeave}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {emp.stats.totalHours.toFixed(1)}h
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Charts View */}
      {viewMode === "charts" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Daily Attendance Overview</CardTitle>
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
              <CardTitle className="text-xl">Attendance Trend (Line)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="PRESENT"
                      stroke={COLORS.PRESENT}
                      strokeWidth={2}
                      dot={{ fill: COLORS.PRESENT, strokeWidth: 2 }}
                      name="Present"
                    />
                    <Line
                      type="monotone"
                      dataKey="LATE"
                      stroke={COLORS.LATE}
                      strokeWidth={2}
                      dot={{ fill: COLORS.LATE, strokeWidth: 2 }}
                      name="Late"
                    />
                    <Line
                      type="monotone"
                      dataKey="ABSENT"
                      stroke={COLORS.ABSENT}
                      strokeWidth={2}
                      dot={{ fill: COLORS.ABSENT, strokeWidth: 2 }}
                      name="Absent"
                    />
                    <Line
                      type="monotone"
                      dataKey="HALF_DAY"
                      stroke={COLORS.HALF_DAY}
                      strokeWidth={2}
                      dot={{ fill: COLORS.HALF_DAY, strokeWidth: 2 }}
                      name="Half Day"
                    />
                    <Line
                      type="monotone"
                      dataKey="ON_LEAVE"
                      stroke={COLORS.ON_LEAVE}
                      strokeWidth={2}
                      dot={{ fill: COLORS.ON_LEAVE, strokeWidth: 2 }}
                      name="On Leave"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Employee Hours Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Employee Work Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={employeeSummaries
                      .sort((a, b) => b.stats.totalHours - a.stats.totalHours)
                      .slice(0, 10)
                      .map((e) => ({
                        name: e.name.length > 15 ? e.name.slice(0, 15) + "..." : e.name,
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
            <CardTitle className="text-xl">Team Calendar View</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-center text-muted-foreground">
                    <th className="py-2 w-32">Employee</th>
                    {eachDayOfInterval({
                      start: startOfWeek(startOfMonth(currentMonth)),
                      end: endOfWeek(endOfMonth(currentMonth)),
                    })
                      .filter((d) => d.getMonth() === currentMonth.getMonth())
                      .slice(0, 31)
                      .map((day) => (
                        <th key={day.toISOString()} className="py-2 w-10">
                          {day.getDate()}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {employees.slice(0, 20).map((emp) => (
                    <tr key={emp.id} className="text-center">
                      <td className="py-2 px-2 text-left font-medium w-32 truncate">{emp.name}</td>
                      {eachDayOfInterval({
                        start: startOfWeek(startOfMonth(currentMonth)),
                        end: endOfWeek(endOfMonth(currentMonth)),
                      })
                        .filter((d) => d.getMonth() === currentMonth.getMonth())
                        .slice(0, 31)
                        .map((day) => {
                          const key = format(day, "yyyy-MM-dd");
                          const record = emp.attendances.find(
                            (a) => format(new Date(a.date), "yyyy-MM-dd") === key
                          );
                          return (
                            <td key={day.toISOString()} className="py-1 px-1">
                              {record && (
                                <span
                                  className={cn(
                                    "w-6 h-6 rounded-full mx-auto block",
                                    statusStyles[record.status as keyof typeof statusStyles] || "bg-gray-300"
                                  )}
                                />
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