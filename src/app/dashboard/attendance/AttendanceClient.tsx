"use client";

import { useState } from "react";
import { format, isToday, isYesterday, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Calendar, Clock, CheckCircle, AlertCircle, MinusCircle, Calendar as CalendarIcon, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";

interface AttendanceClientProps {
  session: {
    user: {
      id: string;
      name: string;
      email: string;
      role: "OWNER" | "EMPLOYEE";
      employeeId?: string;
    };
  };
  attendance: Array<{
    id: string;
    date: Date;
    punchIn: Date | null;
    punchOut: Date | null;
    status: string;
    notes: string | null;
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
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEEE");
};

export default function AttendanceClient({
  session,
  attendance,
  currentMonth,
  prevMonth,
  nextMonth,
}: AttendanceClientProps) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const attendanceMap = new Map(
    attendance.map((a) => [format(new Date(a.date), "yyyy-MM-dd"), a])
  );

  const daysInMonth = eachDayOfInterval({
    start: startOfWeek(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)),
    end: endOfWeek(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)),
  });

  const weeks = [];
  for (let i = 0; i < daysInMonth.length; i += 7) {
    weeks.push(daysInMonth.slice(i, i + 7));
  }

  const stats = {
    present: attendance.filter((a) => a.status === "PRESENT").length,
    late: attendance.filter((a) => a.status === "LATE").length,
    absent: attendance.filter((a) => a.status === "ABSENT").length,
    halfDay: attendance.filter((a) => a.status === "HALF_DAY").length,
    onLeave: attendance.filter((a) => a.status === "ON_LEAVE").length,
  };

  const handleDateClick = (date: Date) => {
    const key = format(date, "yyyy-MM-dd");
    const record = attendanceMap.get(key);
    if (record) {
      setSelectedDate(date);
      setShowDetail(true);
    }
  };

  return (
    <div className="flex-1 p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Attendance</h1>
          <p className="text-muted-foreground mt-1">View and manage your attendance records</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/attendance?month=${prevMonth}`}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prev
          </Button>
          <span className="px-4 font-medium">{format(currentMonth, "MMMM yyyy")}</span>
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/attendance?month=${nextMonth}`}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Present</p>
                <p className="text-2xl font-bold text-green-600">{stats.present}</p>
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
                <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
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
                <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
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
                <p className="text-2xl font-bold text-blue-600">{stats.halfDay}</p>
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
                <p className="text-2xl font-bold text-purple-600">{stats.onLeave}</p>
              </div>
              <CalendarIcon className="h-8 w-8 text-purple-600/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar View */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-xl">Monthly Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-center text-sm text-muted-foreground">
                  <th className="py-2">Sun</th>
                  <th className="py-2">Mon</th>
                  <th className="py-2">Tue</th>
                  <th className="py-2">Wed</th>
                  <th className="py-2">Thu</th>
                  <th className="py-2">Fri</th>
                  <th className="py-2">Sat</th>
                </tr>
              </thead>
              <tbody>
                {weeks.map((week, weekIndex) => (
                  <tr key={weekIndex} className="text-center">
                    {week.map((day, dayIndex) => {
                      const isCurrentMonth = day.getMonth() === currentMonth.getMonth();
                      const key = format(day, "yyyy-MM-dd");
                      const record = attendanceMap.get(key);
                      const isSelected = selectedDate && format(day, "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd");

                      return (
                        <td key={dayIndex} className="relative">
                          <button
                            onClick={() => handleDateClick(day)}
                            disabled={!isCurrentMonth || !record}
                            className={cn(
                              "w-10 h-10 rounded-lg mx-auto transition-all",
                              !isCurrentMonth && "text-muted-foreground/30",
                              isCurrentMonth && !record && "bg-muted hover:bg-muted/50",
                              record && "bg-primary/10 text-primary hover:bg-primary/20 font-medium",
                              isSelected && "ring-2 ring-primary",
                              isToday(day) && "ring-2 ring-primary"
                            )}
                          >
                            {day.getDate()}
                          </button>
                          {record && (
                            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full",
                                  statusStyles[record.status as keyof typeof statusStyles] || "bg-gray-300"
                                )}
                              />
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {Object.entries(statusStyles).map(([status, style]) => (
              <span key={status} className="flex items-center gap-1.5">
                <span className={cn("w-3 h-3 rounded-full", style)} />
                {status}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Attendance List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Day</TableHead>
                <TableHead>Punch In</TableHead>
                <TableHead>Punch Out</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No attendance records for this month
                  </TableCell>
                </TableRow>
              ) : (
                attendance.map((record) => (
                  <TableRow
                    key={record.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => {
                      setSelectedDate(new Date(record.date));
                      setShowDetail(true);
                    }}
                  >
                    <TableCell className="font-medium">{formatDate(record.date)}</TableCell>
                    <TableCell>{getDayLabel(new Date(record.date))}</TableCell>
                    <TableCell>{record.punchIn ? formatTime(record.punchIn) : "-"}</TableCell>
                    <TableCell>{record.punchOut ? formatTime(record.punchOut) : "-"}</TableCell>
                    <TableCell className="font-mono">
                      {record.punchIn && record.punchOut
                        ? calculateWorkHours(record.punchIn, record.punchOut)
                        : record.punchIn
                        ? "Active"
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge className={cn(statusStyles[record.status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800")}>
                        {record.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {record.notes || "-"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Modal */}
      {showDetail && selectedDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowDetail(false)}>
          <Card className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle className="text-xl">
                {format(selectedDate, "EEEE, MMMM d, yyyy")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const key = format(selectedDate, "yyyy-MM-dd");
                const record = attendanceMap.get(key);
                if (!record) return <p className="text-muted-foreground">No record for this day</p>;

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Punch In</p>
                        <p className="text-lg font-semibold">{record.punchIn ? formatTime(record.punchIn) : "Not recorded"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Punch Out</p>
                        <p className="text-lg font-semibold">{record.punchOut ? formatTime(record.punchOut) : "Not recorded"}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge className={cn("text-lg", statusStyles[record.status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800")}>
                        {record.status}
                      </Badge>
                    </div>
                    {record.punchIn && record.punchOut && (
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Hours</p>
                        <p className="text-2xl font-bold font-mono">{calculateWorkHours(record.punchIn, record.punchOut)} hrs</p>
                      </div>
                    )}
                    {record.notes && (
                      <div>
                        <p className="text-sm text-muted-foreground">Notes</p>
                        <p className="text-sm">{record.notes}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button variant="outline" onClick={() => setShowDetail(false)}>
                Close
              </Button>
            </CardFooter          </Card>
        </div>
      )}
    </div>
  );
}