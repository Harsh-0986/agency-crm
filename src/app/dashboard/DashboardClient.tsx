"use client";

import { useState } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Clock, CheckCircle, AlertCircle, MinusCircle, Calendar, User } from "lucide-react";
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

const statusIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  PRESENT: CheckCircle,
  LATE: AlertCircle,
  ABSENT: MinusCircle,
  HALF_DAY: Clock,
  ON_LEAVE: Calendar,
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
        setTimeout(() => window.location.reload(), 800);
      } else {
        toast.error(`Failed to ${label.toLowerCase()}`);
      }
    } catch {
      toast.error(`Something went wrong. Please try again.`);
    } finally {
      setIsPunching(false);
    }
  };

  const getDayLabel = (date: Date) => {
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "EEEE, MMM d");
  };

  const StatusIcon = statusIcons[todayAttendance?.status ?? "PRESENT"] ?? CheckCircle;

  const hasPunchedIn = !!todayAttendance?.punchIn;
  const hasPunchedOut = !!todayAttendance?.punchOut;

  return (
    <div className="flex-1 p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back, {session.user.name ?? "Team"}. Here's your attendance overview.
        </p>
      </div>

      {/* Today&rsquo;s attendance — the primary action on this page */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg">Today's Attendance</CardTitle>
            </div>
            <Badge className={cn(statusStyles[todayAttendance?.status ?? "PRESENT"])}>
              {statusLabels[todayAttendance?.status ?? "PRESENT"]}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          {todayAttendance ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Punch times */}
              <div className="md:col-span-6 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg border border-background">
                  <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Punch In</p>
                    <p className="font-medium">
                      {todayAttendance.punchIn
                        ? formatTime(todayAttendance.punchIn)
                        : "Not punched in"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg border border-background">
                  <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Punch Out</p>
                    <p className="font-medium">
                      {todayAttendance.punchOut
                        ? formatTime(todayAttendance.punchOut)
                        : "Not punched out"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Primary action + status */}
              <div className="md:col-span-6 flex flex-col justify-center">
                <div className="flex items-center justify-center gap-4 mb-6">
                  <StatusIcon className="h-10 w-10" />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
                    <p className="text-2xl font-semibold">
                      {statusLabels[todayAttendance.status ?? "PRESENT"]}
                    </p>
                  </div>
                </div>

                {!hasPunchedIn ? (
                  <Button
                    onClick={() => handlePunch("punch-in", "Punch In")}
                    disabled={isPunching}
                    className="w-full py-3"
                    size="lg"
                  >
                    {isPunching ? (
                      <>
                        <Clock className="mr-2 h-4 w-4 animate-spin" />
                        Punching In...
                      </>
                    ) : (
                      "Punch In"
                    )}
                  </Button>
                ) : !hasPunchedOut ? (
                  <Button
                    onClick={() => handlePunch("punch-out", "Punch Out")}
                    disabled={isPunching}
                    variant="destructive"
                    className="w-full py-3"
                    size="lg"
                  >
                    {isPunching ? (
                      <>
                        <Clock className="mr-2 h-4 w-4 animate-spin" />
                        Punching Out...
                      </>
                    ) : (
                      "Punch Out"
                    )}
                  </Button>
                ) : (
                  <div className="w-full py-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                    Complete for today
                  </div>
                )}

                {hasPunchedIn && hasPunchedOut && todayAttendance.punchIn && todayAttendance.punchOut && (
                  <div className="mt-4 p-3 rounded-lg border border-background text-center">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Work hours</p>
                    <p className="text-xl font-mono font-medium">
                      {calculateWorkHours(todayAttendance.punchIn, todayAttendance.punchOut)} hrs
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <Clock className="h-10 w-10 mx-auto text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-medium mb-2">No attendance recorded today</h3>
              <p className="text-muted-foreground mb-6">Start your day by punching in</p>
              <Button
                onClick={() => handlePunch("punch-in", "Punch In")}
                disabled={isPunching}
                className="w-full sm:w-auto py-3"
                size="lg"
              >
                {isPunching ? (
                  <>
                    <Clock className="mr-2 h-4 w-4 animate-spin" />
                    Punching In...
                  </>
                ) : (
                  "Punch In"
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly summary — compact, single row instead of 5 identical cards */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">This Month</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Present</p>
                <p className="font-medium">{stats.present}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Late</p>
                <p className="font-medium">{stats.late}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MinusCircle className="h-4 w-4 text-red-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Absent</p>
                <p className="font-medium">{stats.absent}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Half Day</p>
                <p className="font-medium">{stats.halfDay}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-purple-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">On Leave</p>
                <p className="font-medium">{stats.onLeave}</p>
              </div>
            </div>
            <Separator orientation="vertical" className="hidden sm:block" />
            <div className="flex items-center gap-2 font-medium text-foreground">
              <span className="text-muted-foreground text-sm uppercase tracking-wider">Total days:</span>
              <span className="ml-1">
                {stats.present + stats.late + stats.absent + stats.halfDay + stats.onLeave}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent attendance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          {recentAttendance.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No attendance records yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentAttendance.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-background/50 hover:border-border/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="h-4 w-4 text-primary" />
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
    </div>
  );
}
