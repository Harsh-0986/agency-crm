"use client";

import { useState } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, LogIn, LogOut, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime, calculateWorkHours } from "@/lib/utils";
import { toast } from "sonner";
import type { Session } from "next-auth";

interface DashboardClientProps {
  session: Session;
  recentAttendance: Array<{
    id: string;
    date: Date;
    punchIn: Date | null;
    punchOut: Date | null;
    status: string;
    notes: string | null;
  }>;
  todayAttendance: {
    id: string;
    date: Date;
    punchIn: Date | null;
    punchOut: Date | null;
    status: string;
    notes: string | null;
  } | null;
  stats: {
    present: number;
    late: number;
    absent: number;
    halfDay: number;
    onLeave: number;
  };
}

const statusStyles: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
  LATE: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  ABSENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900",
  HALF_DAY: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900",
  ON_LEAVE: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900",
};

const statusLabels: Record<string, string> = {
  PRESENT: "Present",
  LATE: "Late",
  ABSENT: "Absent",
  HALF_DAY: "Half Day",
  ON_LEAVE: "On Leave",
};

export default function DashboardClient({
  session,
  recentAttendance,
  todayAttendance,
  stats,
}: DashboardClientProps) {
  const [isPunching, setIsPunching] = useState(false);

  const handlePunch = async (endpoint: "punch-in" | "punch-out", label: string) => {
    setIsPunching(true);
    try {
      const res = await fetch(`/api/attendance/${endpoint}`, { method: "POST" });
      if (res.ok) {
        toast.success(`${label} recorded`);
        setTimeout(() => window.location.reload(), 700);
      } else {
        toast.error(`Failed to ${label.toLowerCase()}`);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsPunching(false);
    }
  };

  const getDayLabel = (date: Date) => {
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "EEE, MMM d");
  };

  const hasPunchedIn = !!todayAttendance?.punchIn;
  const hasPunchedOut = !!todayAttendance?.punchOut;
  const status = todayAttendance?.status ?? "PRESENT";

  const totalDays = stats.present + stats.late + stats.absent + stats.halfDay + stats.onLeave;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back, {session.user.name?.split(" ")[0] ?? "there"}. Here&apos;s what&apos;s happening today.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle className="text-base">Today</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {format(new Date(), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
              {todayAttendance && (
                <Badge variant="outline" className={cn("shrink-0", statusStyles[status])}>
                  {statusLabels[status] ?? status}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LogIn className="size-4" />
                  <span>Punch in</span>
                </div>
                <p className="mt-2 text-xl font-semibold tabular-nums">
                  {todayAttendance?.punchIn ? formatTime(todayAttendance.punchIn) : "—"}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LogOut className="size-4" />
                  <span>Punch out</span>
                </div>
                <p className="mt-2 text-xl font-semibold tabular-nums">
                  {todayAttendance?.punchOut ? formatTime(todayAttendance.punchOut) : "—"}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Timer className="size-4" />
                {hasPunchedIn && hasPunchedOut && todayAttendance?.punchIn && todayAttendance?.punchOut ? (
                  <span>
                    Worked{" "}
                    <span className="font-medium text-foreground">
                      {calculateWorkHours(todayAttendance.punchIn, todayAttendance.punchOut)} hrs
                    </span>
                  </span>
                ) : hasPunchedIn ? (
                  <span>You&apos;re clocked in.</span>
                ) : (
                  <span>You haven&apos;t clocked in yet.</span>
                )}
              </div>

              {!hasPunchedIn ? (
                <Button onClick={() => handlePunch("punch-in", "Punch in")} disabled={isPunching} className="sm:min-w-36">
                  {isPunching ? "Punching in..." : "Punch in"}
                </Button>
              ) : !hasPunchedOut ? (
                <Button onClick={() => handlePunch("punch-out", "Punch out")} disabled={isPunching} variant="outline" className="sm:min-w-36">
                  {isPunching ? "Punching out..." : "Punch out"}
                </Button>
              ) : (
                <div className="inline-flex items-center rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                  Day complete
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">This month</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Your attendance summary</p>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Present</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.present}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Late</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.late}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Absent</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.absent}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-xs text-muted-foreground">Leave / Half day</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.onLeave + stats.halfDay}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
              <span className="text-muted-foreground">Total recorded days</span>
              <span className="font-medium tabular-nums">{totalDays}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Recent attendance</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Your latest records</p>
            </div>
            <CalendarDays className="size-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {recentAttendance.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-muted-foreground">
              No attendance records yet.
            </div>
          ) : (
            <div className="divide-y">
              {recentAttendance.map((record) => (
                <div key={record.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{getDayLabel(new Date(record.date))}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(new Date(record.date))}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {record.punchIn && record.punchOut && (
                      <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
                        {calculateWorkHours(record.punchIn, record.punchOut)} hrs
                      </span>
                    )}
                    <Badge variant="outline" className={cn(statusStyles[record.status])}>
                      {statusLabels[record.status] ?? record.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
