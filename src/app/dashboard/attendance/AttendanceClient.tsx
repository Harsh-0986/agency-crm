"use client";

import { useState } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Clock, LogIn, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Session } from "next-auth";

interface AttendanceRecord {
  id: string;
  date: Date;
  punchIn: Date | null;
  punchOut: Date | null;
  status: string;
  notes: string | null;
}

interface AttendanceClientProps {
  session: Session;
  attendance: AttendanceRecord[];
  currentMonth: Date;
  prevMonth: string;
  nextMonth: string;
}

const statusStyles: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
  LATE: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  ABSENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900",
  HALF_DAY: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900",
  ON_LEAVE: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900",
};

const dotStyles: Record<string, string> = {
  PRESENT: "bg-emerald-500",
  LATE: "bg-amber-500",
  ABSENT: "bg-rose-500",
  HALF_DAY: "bg-sky-500",
  ON_LEAVE: "bg-violet-500",
};

const statusLabels: Record<string, string> = {
  PRESENT: "Present",
  LATE: "Late",
  ABSENT: "Absent",
  HALF_DAY: "Half Day",
  ON_LEAVE: "On Leave",
};

export default function AttendanceClient({
  session,
  attendance,
  currentMonth,
  prevMonth,
  nextMonth,
}: AttendanceClientProps) {
  const [selected, setSelected] = useState<AttendanceRecord | null>(null);

  const byDay = new Map<string, AttendanceRecord>();
  for (const a of attendance) {
    byDay.set(format(new Date(a.date), "yyyy-MM-dd"), a);
  }

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const stats = {
    present: attendance.filter((a) => a.status === "PRESENT").length,
    late: attendance.filter((a) => a.status === "LATE").length,
    absent: attendance.filter((a) => a.status === "ABSENT").length,
    halfDay: attendance.filter((a) => a.status === "HALF_DAY").length,
    onLeave: attendance.filter((a) => a.status === "ON_LEAVE").length,
  };

  const nav = (month: string) => {
    window.location.href = `/dashboard/attendance?month=${month}`;
  };

  const today = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Attendance</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your attendance record for {format(currentMonth, "MMMM yyyy")}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => nav(prevMonth)}>
            <ChevronLeft className="size-4" />
            <span className="sr-only sm:not-sr-only sm:ml-1">Prev</span>
          </Button>
          <div className="min-w-[140px] text-center text-sm font-medium">
            {format(currentMonth, "MMMM yyyy")}
          </div>
          <Button variant="outline" size="sm" onClick={() => nav(nextMonth)}>
            <span className="sr-only sm:not-sr-only sm:mr-1">Next</span>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Present", value: stats.present },
          { label: "Late", value: stats.late },
          { label: "Absent", value: stats.absent },
          { label: "Half day", value: stats.halfDay },
          { label: "On leave", value: stats.onLeave },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Calendar</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Click a marked day to see details.</p>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            <div className="grid grid-cols-7 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="pb-2 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
              {days.map((day) => {
                const key = format(day, "yyyy-MM-dd");
                const record = byDay.get(key);
                const inMonth = isSameMonth(day, currentMonth);
                const isTodayDate = isSameDay(day, today);

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!record}
                    onClick={() => record && setSelected(record)}
                    className={cn(
                      "relative flex h-11 w-full flex-col items-center justify-center rounded-lg text-sm transition-colors sm:h-12",
                      inMonth ? "text-foreground" : "text-muted-foreground/40",
                      record && inMonth && "hover:bg-accent cursor-pointer",
                      !record && "cursor-default",
                      isTodayDate && "ring-1 ring-border bg-accent/50 font-semibold"
                    )}
                  >
                    <span>{format(day, "d")}</span>
                    {record && inMonth && (
                      <span
                        className={cn(
                          "mt-1 h-1.5 w-1.5 rounded-full",
                          dotStyles[record.status] || "bg-muted-foreground"
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
              {Object.entries(statusLabels).map(([key, label]) => (
                <div key={key} className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", dotStyles[key])} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Records</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {attendance.length} {attendance.length === 1 ? "entry" : "entries"} this month
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {attendance.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                No attendance records for this month.
              </div>
            ) : (
              <div className="max-h-[480px] divide-y overflow-y-auto">
                {attendance.map((record) => (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => setSelected(record)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{format(new Date(record.date), "EEE, MMM d")}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {record.punchIn ? formatTime(record.punchIn) : "—"}
                        {" – "}
                        {record.punchOut ? formatTime(record.punchOut) : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {record.punchIn && record.punchOut && (
                        <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
                          {calculateWorkHours(record.punchIn, record.punchOut)}h
                        </span>
                      )}
                      <Badge variant="outline" className={cn("shrink-0", statusStyles[record.status])}>
                        {statusLabels[record.status] ?? record.status}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selected ? format(new Date(selected.date), "EEEE, MMMM d, yyyy") : "Attendance"}
            </DialogTitle>
            <DialogDescription>Attendance details for this day.</DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="outline" className={cn(statusStyles[selected.status])}>
                  {statusLabels[selected.status] ?? selected.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <LogIn className="size-3.5" />
                    Punch in
                  </div>
                  <p className="mt-2 text-base font-semibold tabular-nums">
                    {selected.punchIn ? formatTime(selected.punchIn) : "—"}
                  </p>
                </div>
                <div className="rounded-lg border p-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <LogOut className="size-3.5" />
                    Punch out
                  </div>
                  <p className="mt-2 text-base font-semibold tabular-nums">
                    {selected.punchOut ? formatTime(selected.punchOut) : "—"}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  Total hours
                </div>
                <p className="mt-2 text-base font-semibold tabular-nums">
                  {selected.punchIn && selected.punchOut
                    ? `${calculateWorkHours(selected.punchIn, selected.punchOut)} hrs`
                    : "—"}
                </p>
              </div>

              {selected.notes && (
                <div className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground">Notes</p>
                  <p className="mt-2 text-sm">{selected.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
