"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Save, Calendar, User, Link2, Flag, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "next-auth";

type Stage = "TODO" | "IN_PROGRESS" | "IN_MEETING" | "IN_REVIEW" | "COMPLETED";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Task = {
  id: string;
  name: string;
  priority: Priority;
  status: Stage;
  startDate: string | null;
  dueDate: string | null;
  percentComplete: number;
  remarks: string | null;
  links: string | null;
  content: string | null;
  assignments: { user: { id: string; name: string; email: string } }[];
};

const STAGES: { key: Stage; label: string }[] = [
  { key: "TODO", label: "Todo" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "IN_MEETING", label: "In Meeting" },
  { key: "IN_REVIEW", label: "In Review" },
  { key: "COMPLETED", label: "Completed" },
];

const stageBadge: Record<Stage, string> = {
  TODO: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
  IN_MEETING: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  IN_REVIEW: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
};

function toDateInput(v: string | null) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

type AuditLog = { id: string; action: string; actorName: string | null; details: string | null; createdAt: string | Date };

export default function TaskDetailClient({
  session,
  project,
  task,
  employees,
  auditLogs = [],
}: {
  session: Session;
  project: { id: string; name: string };
  task: Task;
  employees: { id: string; name: string; email: string }[];
  auditLogs?: AuditLog[];
}) {
  const router = useRouter();
  const canEdit = !!session.user; // all logged-in users can edit tasks
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(task.name);
  const [status, setStatus] = useState<Stage>(task.status);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [startDate, setStartDate] = useState(toDateInput(task.startDate));
  const [dueDate, setDueDate] = useState(toDateInput(task.dueDate));
  const [percentComplete, setPercentComplete] = useState(String(task.percentComplete ?? 0));
  const [remarks, setRemarks] = useState(task.remarks || "");
  const [links, setLinks] = useState(task.links || "");
  const [assigneeIds, setAssigneeIds] = useState<string[]>(task.assignments?.map((a) => a.user.id) || []);
  const [content, setContent] = useState(task.content || "");

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          status,
          priority,
          startDate: startDate || null,
          dueDate: dueDate || null,
          percentComplete: Number(percentComplete || 0),
          remarks,
          links,
          assigneeIds,
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed to save task"); return; }
      toast.success("Task saved");
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href={`/dashboard/projects/${project.id}`} className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            {project.name}
          </Link>
          <span>/</span>
          <span className="truncate text-foreground">{name || "Untitled task"}</span>
        </div>
        {canEdit && (
          <Button onClick={save} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save"}
          </Button>
        )}
      </div>

      <div className="space-y-6">
        {/* Title */}
        <div>
          {canEdit ? (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Untitled task"
              className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/40"
            />
          ) : (
            <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
          )}
        </div>

        {/* Properties */}
        <div className="rounded-xl border bg-card">
          <div className="grid divide-y sm:divide-y-0 sm:divide-x sm:grid-cols-2 lg:grid-cols-3">
            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5" />Status</div>
              {canEdit ? (
                <Select value={status} onValueChange={(v) => setStatus(v as Stage)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Badge variant="outline" className={cn(stageBadge[status])}>{STAGES.find(s=>s.key===status)?.label}</Badge>
              )}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Flag className="h-3.5 w-3.5" />Priority</div>
              {canEdit ? (
                <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              ) : <p className="text-sm">{priority}</p>}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><User className="h-3.5 w-3.5" />Assigned to</div>
              {canEdit ? (
                <div className="max-h-40 overflow-y-auto rounded-lg border p-2 space-y-1.5">
                  {employees.length === 0 ? (
                    <p className="text-xs text-muted-foreground px-1">No employees</p>
                  ) : employees.filter((e: any) => e.role !== "CLIENT").map((e) => (
                    <label key={e.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={assigneeIds.includes(e.id)}
                        onChange={() => setAssigneeIds((prev) => prev.includes(e.id) ? prev.filter((x) => x !== e.id) : [...prev, e.id])}
                        className="rounded border-input"
                      />
                      <span className="truncate">{e.name}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm">{task.assignments?.map((a) => a.user.name).join(", ") || "Unassigned"}</p>
              )}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Calendar className="h-3.5 w-3.5" />Start date</div>
              {canEdit ? <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9" /> : <p className="text-sm">{startDate || "—"}</p>}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Calendar className="h-3.5 w-3.5" />Due date</div>
              {canEdit ? <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-9" /> : <p className="text-sm">{dueDate || "—"}</p>}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">%</div>
              {canEdit ? <Input type="number" min={0} max={100} value={percentComplete} onChange={(e) => setPercentComplete(e.target.value)} className="h-9" /> : <p className="text-sm">{percentComplete}%</p>}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Remarks</Label>
            {canEdit ? <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Short remarks..." /> : <p className="text-sm">{remarks || "—"}</p>}
          </div>
          <div className="space-y-2">
            <Label className="text-muted-foreground flex items-center gap-2"><Link2 className="h-3.5 w-3.5" />Links</Label>
            {canEdit ? <Input value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://..." /> : (
              links ? <a href={links} target="_blank" rel="noreferrer" className="text-sm text-primary underline underline-offset-4 break-all">{links}</a> : <p className="text-sm">—</p>
            )}
          </div>
        </div>

        {/* Notion-like content area */}
        <div className="space-y-2">
          <Label className="text-muted-foreground">Notes / Description</Label>
          {canEdit ? (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write task details, notes, checklist, links, anything..."
              className="min-h-[360px] w-full resize-y rounded-xl border bg-background px-4 py-4 text-sm leading-7 outline-none placeholder:text-muted-foreground/40 focus:ring-2 focus:ring-ring/30"
            />
          ) : (
            <div className="min-h-[200px] whitespace-pre-wrap rounded-xl border bg-muted/20 px-4 py-4 text-sm leading-7">
              {content || <span className="text-muted-foreground">No notes yet.</span>}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Audit trail</h2>
            <p className="text-xs text-muted-foreground">Who changed this task and when.</p>
          </div>
          <div className="rounded-xl border bg-card divide-y">
            {auditLogs.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No activity yet.</p>
            ) : auditLogs.map((log) => {
              let details: any = null;
              try { details = log.details ? JSON.parse(log.details) : null; } catch {}
              return (
                <div key={log.id} className="p-4 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{log.actorName || "System"}</span>{" "}
                      <span className="text-muted-foreground">{log.action.toLowerCase()}</span>{" "}
                      <span className="text-muted-foreground">this task</span>
                    </p>
                    {details?.changes && (
                      <p className="mt-1 text-xs text-muted-foreground break-words">
                        Changed: {Object.keys(details.changes).filter((k) => details.changes[k] !== undefined).join(", ") || "—"}
                      </p>
                    )}
                    {details?.name && log.action === "CREATED" && (
                      <p className="mt-1 text-xs text-muted-foreground truncate">“{details.name}”</p>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0">
                    {new Date(log.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
