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

interface DashboardClientProps {
  session: {
    user: {
      id: string;
      name: string;
      email: string;
      role: "OWNER" | "EMPLOYEE";
      employeeId?: string;
    };
  };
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

const statusStyles = {
  PRESENT: "bg-green-100 text-green-800",
  LATE: "bg-yellow-100 text-yellow-800",
  ABSENT: "bg-red-100 text-red-800",
  HALF_DAY: "bg-blue-100 text-blue-800",
  ON_LEAVE: "bg-purple-100 text-purple-800",
};

const statusIcons = {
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
  const [isPunchingIn, setIsPunchingIn] = useState(false);
  const [isPunchingOut, setIsPunchingOut] = useState(false);

  const handlePunchIn = async () => {
    setIsPunchingIn(true);
    try {
      const res = await fetch("/api/attendance/punch-in", { method: "POST" });
      if (res.ok) {
        window.location.reload();
      }
    } catch {
      alert("Failed to punch in");
    } finally {
      setIsPunchingIn(false);
    }
  };

  const handlePunchOut = async () => {
    setIsPunchingOut(true);
    try {
      const res = await fetch("/api/attendance/punch-out", { method: "POST" });
      if (res.ok) {
        window.location.reload();
      }
    } catch {
      alert("Failed to punch out");
    } finally {
      setIsPunchingOut(false);
    }
  };

  const getDayLabel = (date: Date) => {
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "EEEE, MMM d");
  };

  return (
    <div className="flex-1 p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back, {session.user.name}. Here's your attendance overview.
        </p>
      </div>

      {/* Today's Attendance Card */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xl">Today's Attendance</CardTitle>
          <Badge variant="outline" className="text-xs">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </Badge>
        </CardHeader>
        <CardContent>
          {todayAttendance ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Punch In</span>
                </div>
                <div className="text-2xl font-semibold">
                  {todayAttendance.punchIn
                    ? formatTime(todayAttendance.punchIn)
                    : <span className="text-muted-foreground">Not punched in</span>}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Punch Out</span>
                </div>
                <div className="text-2xl font-semibold">
                  {todayAttendance.punchOut
                    ? formatTime(todayAttendance.punchOut)
                    : <span className="text-muted-foreground">Not punched out</span>}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Status</span>
                </div>
                <Badge className={cn("text-lg px-3 py-1.5", statusStyles[todayAttendance.status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800")}>
                  {todayAttendance.status}
                </Badge>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No attendance recorded today</h3>
              <p className="text-muted-foreground mb-4">Start your day by punching in</p>
              <Button onClick={handlePunchIn} disabled={isPunchingIn} size="lg" className="w-full sm:w-auto">
                {isPunchingIn ? "Punching In..." : "Punch In"}
              </Button>
            </div>
          )}

          {todayAttendance?.punchIn && !todayAttendance?.punchOut && (
            <div className="mt-4 pt-4 border-t">
              <Button onClick={handlePunchOut} disabled={isPunchingOut} size="lg" variant="destructive" className="w-full sm:w-auto">
                {isPunchingOut ? "Punching Out..." : "Punch Out"}
              </Button>
            </div>
          )}

          {todayAttendance?.punchIn && todayAttendance?.punchOut && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Work hours: <span className="font-medium text-foreground">
                  {calculateWorkHours(todayAttendance.punchIn, todayAttendance.punchOut)} hrs
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Stats */}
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
              <Calendar className="h-8 w-8 text-purple-600/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Attendance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Recent Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          {recentAttendance.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No attendance records yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAttendance.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{getDayLabel(new Date(record.date))}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(record.date), "MMMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={cn(statusStyles[record.status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800")}>
                      {record.status}
                    </Badge>
                    {record.punchIn && record.punchOut && (
                      <span className="text-sm text-muted-foreground font-mono">
                        {calculateWorkHours(record.punchIn, record.punchOut)}h
                      </span>
                    )}
                    {record.punchIn && !record.punchOut && (
                      <span className="text-sm text-yellow-600 font-mono">
                        {formatTime(record.punchIn)} - Active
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