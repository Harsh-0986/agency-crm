"use client";

import { useState } from "react";
import { format, isToday, isYesterday, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  MinusCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Session } from "next-auth";

interface AttendanceClientProps {
  session: Session;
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
  const [openDate, setOpenDate] = useState<Date | null>(null);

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
      setOpenDate(date);
    }
  };

  const recordFor = (day: Date) => attendanceMap.get(format(day, "yyyy-MM-dd"));

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Attendance</h1>
          <p className="text-muted-foreground mt-1">
            View and manage your attendance records for
            {" "}
            <span className="font-medium">{format(currentMonth, "MMMM yyyy")}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/attendance?month=${prevMonth}`}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prev
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/attendance?month=${nextMonth}`}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Compact stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Present</p>
                <p className="text-xl font-bold">{stats.present}</p>
              </div>
              <CheckCircle className="h-5 w-5 text-green-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Late</p>
                <p className="text-xl font-bold">{stats.late}</p>
              </div>
              <AlertCircle className="h-5 w-5 text-yellow-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Absent</p>
                <p className="text-xl font-bold">{stats.absent}</p>
              </div>
              <MinusCircle className="h-5 w-5 text-red-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Half Day</p>
                <p className="text-xl font-bold">{stats.halfDay}</p>
              </div>
              <Clock className="h-5 w-5 text-blue-600/20" />
            </div>
          </CardContent>
        </Card>
        <Card className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">On Leave</p>
                <p className="text-xl font-bold">{stats.onLeave}</p>
              </div>
              <Calendar className="h-5 w-5 text-purple-600/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar view */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Monthly Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-center text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="py-3">Sun</th>
                  <th className="py-3">Mon</th>
                  <th className="py-3">Tue</th>
                  <th className="py-3">Wed</th>
                  <th className="py-3">Thu</th>
                  <th className="py-3">Fri</th>
                  <th className="py-3">Sat</th>
                </tr>
              </thead>
              <tbody>
                {weeks.map((week, weekIndex) => (
                  <tr key={weekIndex} className="text-center">
                    {week.map((day, dayIndex) => {
                      const isCurrentMonth = day.getMonth() === currentMonth.getMonth();
                      const record = recordFor(day);
                      const isSelected = selectedDate && format(day, "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd");

                      return (
                        <td key={dayIndex} className="relative">
                          <button
                            onClick={() => handleDateClick(day)}
                            disabled={!isCurrentMonth || !record}
                            className={cn(
                              "w-9 h-9 rounded-lg mx-auto transition-all",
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
                                  "w-2 h-2 rounded-full",
                                  statusStyles[record.status] || "bg-gray-300"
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
        </CardContent>
      </Card>

      {/* Attendance list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          {attendance.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No attendance records for this month</p>
            </div>
          ) : (
            <div className="space-y-1">
              {attendance.map((record) => (
                <div
                  key={record.id}
                  onClick={() => {
                    setSelectedDate(new Date(record.date));
                    setOpenDate(new Date(record.date));
                  }}
                  className="flex items-center justify-between p-3 rounded-lg border border-background/50 hover:border-border/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <UserIcon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{getDayLabel(new Date(record.date))}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(new Date(record.date))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={cn(statusStyles[record.status])}>
                      {statusLabels[record.status]}
                    </Badge>
                    {record.punchIn && record.punchOut && (
                      <span className="text-xs text-muted-foreground font-mono">
                        {calculateWorkHours(record.punchIn, record.punchOut)}h
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <Dialog open={openDate !== null} onOpenChange={(open) => {
        if (!open) setOpenDate(null);
      }}>
        <DialogTrigger asChild>
          <span />
        </DialogTrigger>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-lg">
              {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Attendance Detail"}
            </DialogTitle>
            <DialogDescription>
              Punch times and status for the selected day.
            </DialogDescription>
          </DialogHeader>
          <DialogContent className="space-y-4">
            {(() => {
              if (!selectedDate) return null;
              const key = format(selectedDate, "yyyy-MM-dd");
              const record = attendanceMap.get(key);
              if (!record) return <p className="text-muted-foreground">No record for this day</p>;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Punch In</p>
                      <p className="text-lg font-semibold">
                        {record.punchIn ? formatTime(record.punchIn) : "Not recorded"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Punch Out</p>
                      <p className="text-lg font-semibold">
                        {record.punchOut ? formatTime(record.punchOut) : "Not recorded"}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
                    <Badge className={cn(statusStyles[record.status], "text-lg px-3 py-1.5")}>
                      {statusLabels[record.status]}
                    </Badge>
                  </div>
                  {record.punchIn && record.punchOut && (
                    <div className="p-3 rounded-lg border border-background/50">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Hours</p>
                      <p className="text-2xl font-bold font-mono">
                        {calculateWorkHours(record.punchIn, record.punchOut)} hrs
                      </p>
                    </div>
                  )}
                  {record.notes && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Notes</p>
                      <p className="text-sm">{record.notes}</p>
                    </div>
                  )}
                </div>
              );
            })()}
          </DialogContent>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDate(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-4 w-4", className)}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}
