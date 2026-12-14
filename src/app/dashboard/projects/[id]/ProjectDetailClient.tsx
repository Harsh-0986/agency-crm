"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { ArrowLeft, Plus, MoreHorizontal, LayoutGrid, List, Pencil, Trash2, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "next-auth";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@/components/reui/kanban";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";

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

type Project = {
  id: string;
  name: string;
  clientName: string | null;
  phone: string | null;
  ownerName: string | null;
  reference: string | null;
  stage: Stage;
  amountRs: number | null;
  completed: boolean;
  paymentStatus: "PENDING" | "PARTIAL" | "PAID";
  notes: string | null;
  assignments: { user: { id: string; name: string; email: string } }[];
  tasks: Task[];
};

const STAGES: { key: Stage; label: string; dot: string }[] = [
  { key: "TODO", label: "Todo", dot: "bg-zinc-400" },
  { key: "IN_PROGRESS", label: "In Progress", dot: "bg-blue-500" },
  { key: "IN_MEETING", label: "In Meeting", dot: "bg-amber-500" },
  { key: "IN_REVIEW", label: "In Review", dot: "bg-violet-500" },
  { key: "COMPLETED", label: "Completed", dot: "bg-emerald-500" },
];

const stageBadge: Record<Stage, string> = {
  TODO: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
  IN_MEETING: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  IN_REVIEW: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
};

const priorityBadge: Record<Priority, string> = {
  LOW: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  MEDIUM: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900",
  HIGH: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  URGENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900",
};

const emptyTask = {
  name: "",
  priority: "MEDIUM" as Priority,
  status: "TODO" as Stage,
  startDate: "",
  dueDate: "",
  percentComplete: "0",
  remarks: "",
  links: "",
  assigneeIds: [] as string[],
};

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function fmtDateShort(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function ProjectDetailClient({
  session,
  project,
  employees,
}: {
  session: Session;
  project: Project;
  employees: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const isOwner = session.user.role === "OWNER";
  const isClient = session.user.role === "CLIENT";
  const canEditTasks = isOwner || session.user.role === "EMPLOYEE";
  const [tasks, setTasks] = useState<Task[]>(project.tasks || []);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyTask);
  const [saving, setSaving] = useState(false);
  const [deliverables, setDeliverables] = useState<any[]>((project as any).deliverables || []);
  const [updates, setUpdates] = useState<any[]>((project as any).updates || []);
  const [comments, setComments] = useState<any[]>((project as any).comments || []);
  const [commentBody, setCommentBody] = useState("");
  const [savingComment, setSavingComment] = useState(false);
  const [dForm, setDForm] = useState({ name: "", totalPromised: "0", doneTillDate: "0" });
  const [uForm, setUForm] = useState({ title: "", body: "" });
  const [savingD, setSavingD] = useState(false);
  const [savingU, setSavingU] = useState(false);

  const addDeliverable = async () => {
    if (!dForm.name.trim()) return;
    setSavingD(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/deliverables`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: dForm.name, totalPromised: Number(dForm.totalPromised||0), doneTillDate: Number(dForm.doneTillDate||0) }) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed"); return; }
      setDeliverables((p) => [...p, data]);
      setDForm({ name: "", totalPromised: "0", doneTillDate: "0" });
      toast.success("Deliverable added");
    } catch { toast.error("Something went wrong"); } finally { setSavingD(false); }
  };

  const updateDeliverable = async (id: string, patch: any) => {
    try {
      const res = await fetch(`/api/projects/${project.id}/deliverables/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed"); return; }
      setDeliverables((p) => p.map((d) => d.id === id ? data : d));
    } catch { toast.error("Something went wrong"); }
  };

  const deleteDeliverable = async (id: string) => {
    if (!confirm("Delete this deliverable?")) return;
    try {
      const res = await fetch(`/api/projects/${project.id}/deliverables/${id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Failed"); return; }
      setDeliverables((p) => p.filter((d) => d.id !== id));
    } catch { toast.error("Something went wrong"); }
  };

  const addUpdate = async () => {
    if (!uForm.title.trim()) return;
    setSavingU(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/updates`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(uForm) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed"); return; }
      setUpdates((p) => [data, ...p]);
      setUForm({ title: "", body: "" });
      toast.success("Update posted");
    } catch { toast.error("Something went wrong"); } finally { setSavingU(false); }
  };

  const deleteUpdate = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${project.id}/updates/${id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Failed"); return; }
      setUpdates((p) => p.filter((u) => u.id !== id));
    } catch { toast.error("Something went wrong"); }
  };

  const addComment = async () => {
    const body = commentBody.trim();
    if (!body) return;
    setSavingComment(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed"); return; }
      setComments((p) => [...p, data]);
      setCommentBody("");
    } catch { toast.error("Something went wrong"); } finally { setSavingComment(false); }
  };

  const deleteComment = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${project.id}/comments/${id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Failed"); return; }
      setComments((p) => p.filter((c) => c.id !== id));
    } catch { toast.error("Something went wrong"); }
  };

  const columns = useMemo(() => {
    const m = {} as Record<string, Task[]>;
    for (const s of STAGES) m[s.key] = [];
    for (const t of tasks) (m[t.status] ||= []).push(t);
    return m;
  }, [tasks]);

  const refresh = async () => {
    const res = await fetch(`/api/projects/${project.id}/tasks`, { cache: "no-store" });
    if (res.ok) setTasks(await res.json());
    router.refresh();
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          percentComplete: Number(form.percentComplete || 0),
          startDate: form.startDate || null,
          dueDate: form.dueDate || null,
          assigneeIds: form.assigneeIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed to create task"); return; }
      toast.success("Task created");
      setOpen(false);
      setForm(emptyTask);
      await refresh();
    } catch { toast.error("Something went wrong"); }
    finally { setSaving(false); }
  };

  const moveTask = async (taskId: string, status: Stage) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === status) return;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
    const res = await fetch(`/api/projects/${project.id}/tasks/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) { toast.error("Failed to move task"); await refresh(); }
  };

  const deleteTask = async (taskId: string) => {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/projects/${project.id}/tasks/${taskId}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Failed to delete task"); return; }
    toast.success("Task deleted");
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/projects")} className="mt-0.5 shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
            <Badge variant="outline" className={cn(stageBadge[project.stage])}>{STAGES.find((s) => s.key === project.stage)?.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {[project.clientName, project.ownerName].filter(Boolean).join(" · ") || "No client/owner info"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOwner && (
            <Button variant="outline" onClick={() => router.push(`/dashboard/projects/${project.id}/edit`)}>
              <Pencil className="mr-2 h-4 w-4" />Edit project
            </Button>
          )}
          {canEditTasks && (
            <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Add task</Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Payment</p><p className="mt-1 text-sm font-medium">{project.paymentStatus}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Amount</p><p className="mt-1 text-sm font-medium tabular-nums">{project.amountRs != null ? `₹${project.amountRs.toLocaleString()}` : "—"}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Reference</p><p className="mt-1 text-sm font-medium">{project.reference || "—"}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Assigned team</p><div className="mt-1 space-y-1">{project.assignments.filter((a: any) => a.user.role !== "CLIENT").length === 0 ? <p className="text-sm font-medium">Unassigned</p> : project.assignments.filter((a: any) => a.user.role !== "CLIENT").map((a: any) => (<div key={a.user.id} className="text-sm"><span className="font-medium">{a.user.name}</span>{(a.user.phone || a.user.email) && <span className="text-muted-foreground"> · {a.user.phone || a.user.email}</span>}</div>))}</div></CardContent></Card>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Tasks</h2>
          <p className="text-sm text-muted-foreground">{tasks.length} tasks in this project.</p>
        </div>
        <div className="flex rounded-lg border p-1">
          <Button variant={view === "kanban" ? "secondary" : "ghost"} size="sm" onClick={() => setView("kanban")}><LayoutGrid className="mr-1.5 h-4 w-4" />Kanban</Button>
          <Button variant={view === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setView("list")}><List className="mr-1.5 h-4 w-4" />List</Button>
        </div>
      </div>

      {view === "kanban" ? (
        <div className="overflow-x-auto pb-2">
          <Kanban<Task>
            value={columns}
            onValueChange={(next) => {
              if (!canEditTasks) return;
              console.log("[kanban-ui] onValueChange", Object.keys(next).map(k=>k+":"+((next as any)[k]?.length??0)));
              const flat = STAGES.flatMap((s) => (next[s.key] || []).map((t) => ({ ...t, status: s.key })));
              setTasks((prev) => {
                const prevById = new Map(prev.map((t) => [t.id, t.status]));
                for (const item of flat) {
                  const oldStatus = prevById.get(item.id);
                  if (oldStatus && oldStatus !== item.status) {
                    console.log("[kanban-ui] persist move", item.id, oldStatus, "->", item.status);
                    void fetch(`/api/projects/${project.id}/tasks/${item.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: item.status }) })
                      .then((r) => { if (!r.ok) console.error("[kanban-ui] persist failed", r.status); });
                  }
                }
                return flat;
              });
            }}
            getItemValue={(item) => item.id}
            onValueCommit={(_value, meta) => {
              console.log("[kanban-ui] onValueCommit", meta.kind, meta.activeContainer, "->", meta.overContainer, "overId:", meta.event.over?.id);
              if (meta.kind !== "item") return;
              const overId = meta.event.over?.id as string | undefined;
              const isColumnId = !!overId && STAGES.some((s) => s.key === overId);
              let target = isColumnId ? (overId as Stage) : (meta.overContainer as Stage);
              // fallback: if stale meta says same container, trust the actual over column
              if (target === meta.activeContainer && isColumnId && overId !== meta.activeContainer) {
                target = overId as Stage;
              }
              if (target && target !== meta.activeContainer) {
                void moveTask(meta.event.active.id as string, target);
              }
            }}
            className="min-w-[1180px]"
          >
            <KanbanBoard className="grid-cols-5 gap-4 auto-rows-fr">
              {STAGES.map((col) => {
                const items = columns[col.key] || [];
                return (
                  <KanbanColumn key={col.key} value={col.key} disabled={!canEditTasks}>
                    <Frame spacing="sm" className="h-full min-h-[320px]">
                      <FrameHeader className="flex flex-row items-center gap-2 px-3 py-2.5">
                        <div className={cn("size-2.5 rounded-full", col.dot)} />
                        <FrameTitle className="text-sm font-medium">{col.label}</FrameTitle>
                        <Badge variant="outline" className="ml-auto tabular-nums text-[10px] px-1.5 py-0">{items.length}</Badge>
                      </FrameHeader>
                      <KanbanColumnContent value={col.key} className="flex flex-col gap-2.5 p-2">
                        {items.length === 0 ? (
                          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">No tasks</div>
                        ) : items.map((t) => (
                          <KanbanItem key={t.id} value={t.id} disabled={!canEditTasks}>
                            <KanbanItemHandle className="block">
                              <Frame variant="ghost" spacing="sm" className="p-0">
                                <FramePanel className="p-3 hover:bg-muted/30 transition-colors">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                      <Link
                                        href={`/dashboard/projects/${project.id}/tasks/${t.id}`}
                                        className="block text-sm font-medium leading-5 hover:underline"
                                        onPointerDown={(e) => e.stopPropagation()}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {t.name}
                                      </Link>
                                    </div>
                                    {canEditTasks && (
                                      <div onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                                        <DropdownMenu>
                                          <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                                            <MoreHorizontal className="h-4 w-4" />
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end">
                                            {STAGES.filter((s) => s.key !== t.status).map((s) => (
                                              <DropdownMenuItem key={s.key} onClick={() => moveTask(t.id, s.key)}>Move to {s.label}</DropdownMenuItem>
                                            ))}
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem onClick={() => deleteTask(t.id)} className="text-red-600 focus:text-red-600">
                                              <Trash2 className="mr-2 h-4 w-4" />Delete
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </div>
                                    )}
                                  </div>

                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    <Badge variant="outline" className={cn("text-[10px]", priorityBadge[t.priority])}>{t.priority}</Badge>
                                    <span className="text-[11px] text-muted-foreground">{t.percentComplete}%</span>
                                  </div>

                                  <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                    <span className="truncate">{t.assignments?.map((a) => a.user.name.split(" ")[0]).join(", ") || "Unassigned"}</span>
                                    {fmtDateShort(t.dueDate) && (
                                      <span className="inline-flex items-center gap-1 shrink-0">
                                        <Calendar className="h-3 w-3" />
                                        {fmtDateShort(t.dueDate)}
                                      </span>
                                    )}
                                  </div>
                                </FramePanel>
                              </Frame>
                            </KanbanItemHandle>
                          </KanbanItem>
                        ))}
                      </KanbanColumnContent>
                    </Frame>
                  </KanbanColumn>
                );
              })}
            </KanbanBoard>
            <KanbanOverlay>
              {({ value }) => {
                const tItem = tasks.find((x) => x.id === value);
                if (!tItem) return null;
                return (
                  <div className="w-[260px] rounded-lg border bg-card p-3 shadow-xl ring-2 ring-primary/20">
                    <p className="text-sm font-medium">{tItem.name}</p>
                  </div>
                );
              }}
            </KanbanOverlay>
          </Kanban>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto px-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead>%</TableHead>
                    <TableHead>Assigned to</TableHead>
                    {canEditTasks && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.length === 0 ? (
                    <TableRow><TableCell colSpan={canEditTasks ? 8 : 7} className="py-10 text-center text-muted-foreground">No tasks yet.</TableCell></TableRow>
                  ) : tasks.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">
                        <Link href={`/dashboard/projects/${project.id}/tasks/${t.id}`} className="hover:underline">{t.name}</Link>
                        {t.remarks && <div className="text-xs text-muted-foreground truncate max-w-[260px]">{t.remarks}</div>}
                      </TableCell>
                      <TableCell><Badge variant="outline" className={cn(priorityBadge[t.priority])}>{t.priority}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={cn(stageBadge[t.status])}>{STAGES.find((s) => s.key === t.status)?.label}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(t.startDate)}</TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(t.dueDate)}</TableCell>
                      <TableCell className="tabular-nums">{t.percentComplete}%</TableCell>
                      <TableCell className="text-muted-foreground">{t.assignments?.map((a) => a.user.name).join(", ") || "—"}</TableCell>
                      {canEditTasks && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/projects/${project.id}/tasks/${t.id}`)}><Pencil className="mr-2 h-4 w-4" />Open</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => deleteTask(t.id)} className="text-red-600 focus:text-red-600"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="border-b px-6 py-5">
            <h2 className="text-base font-semibold">Comments</h2>
            <p className="mt-1 text-sm text-muted-foreground">Discuss this project with the team and client.</p>
          </div>
          <div className="p-6 space-y-4">
            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No comments yet.</p>
              ) : comments.map((c) => {
                const mine = c.userId === (session.user as any).id;
                return (
                  <div key={c.id} className={"rounded-xl border p-4 " + (mine ? "bg-muted/20" : "")}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium">{c.userName}</p>
                          <span className="text-[11px] text-muted-foreground rounded-full border px-2 py-0.5">{c.userRole}</span>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{c.body}</p>
                        <p className="mt-2 text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                      </div>
                      {(isOwner || mine) && (
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive shrink-0" onClick={() => deleteComment(c.id)}>Delete</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">
              <Input value={commentBody} onChange={(e) => setCommentBody(e.target.value)} placeholder="Write a comment..." onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addComment(); } }} />
              <Button onClick={addComment} disabled={savingComment || !commentBody.trim()}>{savingComment ? "Posting..." : "Send"}</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>Add a task to {project.name}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createTask} className="space-y-4">
            <div className="space-y-2">
              <Label>Task name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Design homepage" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Stage })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Start date</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Due date</Label>
                <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>% Complete</Label>
                <Input type="number" min={0} max={100} value={form.percentComplete} onChange={(e) => setForm({ ...form, percentComplete: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Assigned to</Label>
                <div className="max-h-40 overflow-y-auto rounded-lg border p-3 space-y-2">
                  {project.assignments.filter((a: any) => a.user.role !== "CLIENT").length === 0 ? (
                    <p className="text-sm text-muted-foreground">No project members to assign.</p>
                  ) : project.assignments.filter((a: any) => a.user.role !== "CLIENT").map((a) => (
                    <label key={a.user.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.assigneeIds.includes(a.user.id)}
                        onChange={() => setForm((f) => ({ ...f, assigneeIds: f.assigneeIds.includes(a.user.id) ? f.assigneeIds.filter((x) => x !== a.user.id) : [...f.assigneeIds, a.user.id] }))}
                        className="rounded border-input"
                      />
                      <span className="truncate">{a.user.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Notes / remarks" />
            </div>
            <div className="space-y-2">
              <Label>Links</Label>
              <Input value={form.links} onChange={(e) => setForm({ ...form, links: e.target.value })} placeholder="https://..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Creating..." : "Create task"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="border-b px-6 py-5">
              <h2 className="text-base font-semibold">Deliverables</h2>
              <p className="mt-1 text-sm text-muted-foreground">What was promised and what is done till date.</p>
            </div>
            <div className="p-6 space-y-4">
              {isOwner && (
                <div className="grid gap-3 sm:grid-cols-[1fr_120px_120px_auto] items-end">
                  <div className="space-y-1.5">
                    <Label>Deliverable</Label>
                    <Input value={dForm.name} onChange={(e) => setDForm({ ...dForm, name: e.target.value })} placeholder="e.g. Website pages" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Total promised</Label>
                    <Input type="number" min={0} value={dForm.totalPromised} onChange={(e) => setDForm({ ...dForm, totalPromised: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Done till date</Label>
                    <Input type="number" min={0} value={dForm.doneTillDate} onChange={(e) => setDForm({ ...dForm, doneTillDate: e.target.value })} />
                  </div>
                  <Button onClick={addDeliverable} disabled={savingD}>{savingD ? "Adding..." : "Add"}</Button>
                </div>
              )}
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="px-4">Name</TableHead>
                      <TableHead className="px-4 text-right">Promised</TableHead>
                      <TableHead className="px-4 text-right">Done</TableHead>
                      {isOwner && <TableHead className="px-4 text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliverables.length === 0 ? (
                      <TableRow><TableCell colSpan={isOwner ? 4 : 3} className="px-4 py-8 text-center text-sm text-muted-foreground">No deliverables yet.</TableCell></TableRow>
                    ) : deliverables.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="px-4 py-3 font-medium">{d.name}</TableCell>
                        <TableCell className="px-4 py-3 text-right">{d.totalPromised}</TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          {isOwner ? (
                            <Input type="number" min={0} className="ml-auto h-8 w-24" defaultValue={d.doneTillDate}
                              onBlur={(e) => {
                                const val = Number(e.target.value || 0);
                                if (val !== d.doneTillDate) updateDeliverable(d.id, { doneTillDate: val });
                              }} />
                          ) : d.doneTillDate}
                        </TableCell>
                        {isOwner && (
                          <TableCell className="px-4 py-3 text-right">
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => deleteDeliverable(d.id)}>Delete</Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="border-b px-6 py-5">
              <h2 className="text-base font-semibold">Updates</h2>
              <p className="mt-1 text-sm text-muted-foreground">Project updates shared with the team and client.</p>
            </div>
            <div className="p-6 space-y-4">
              {isOwner && (
                <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                  <div className="space-y-1.5">
                    <Label>Update title</Label>
                    <Input value={uForm.title} onChange={(e) => setUForm({ ...uForm, title: e.target.value })} placeholder="What's new?" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Details (optional)</Label>
                    <Input value={uForm.body} onChange={(e) => setUForm({ ...uForm, body: e.target.value })} placeholder="Add more context..." />
                  </div>
                  <Button onClick={addUpdate} disabled={savingU}>{savingU ? "Posting..." : "Post update"}</Button>
                </div>
              )}
              <div className="space-y-3">
                {updates.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No updates yet.</p>
                ) : updates.map((u) => (
                  <div key={u.id} className="rounded-xl border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">{u.title}</p>
                        {u.body && <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{u.body}</p>}
                        <p className="mt-2 text-xs text-muted-foreground">{u.createdByName || "Admin"} · {new Date(u.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                      </div>
                      {isOwner && (
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive shrink-0" onClick={() => deleteUpdate(u.id)}>Delete</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
