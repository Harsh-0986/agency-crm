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
import { Plus, MoreHorizontal, LayoutGrid, List, Trash2, Calendar, FolderKanban } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "next-auth";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@/components/reui/kanban";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";

type Stage = "TODO" | "IN_PROGRESS" | "IN_MEETING" | "IN_REVIEW" | "COMPLETED";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Task = {
  id: string;
  projectId: string;
  name: string;
  priority: Priority;
  status: Stage;
  startDate: string | null;
  dueDate: string | null;
  percentComplete: number;
  remarks: string | null;
  links: string | null;
  assignments: { user: { id: string; name: string; email: string } }[];
  project: { id: string; name: string; stage: Stage };
};

const STAGES: { key: Stage; label: string; dot: string }[] = [
  { key: "TODO", label: "Todo", dot: "bg-zinc-400" },
  { key: "IN_PROGRESS", label: "In Progress", dot: "bg-blue-500" },
  { key: "IN_MEETING", label: "In Meeting", dot: "bg-amber-500" },
  { key: "IN_REVIEW", label: "In Review", dot: "bg-violet-500" },
  { key: "COMPLETED", label: "Completed", dot: "bg-emerald-500" },
];

const priorityBadge: Record<Priority, string> = {
  LOW: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  MEDIUM: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900",
  HIGH: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  URGENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900",
};

const stageBadge: Record<Stage, string> = {
  TODO: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
  IN_MEETING: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  IN_REVIEW: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
};

const emptyTask = {
  name: "",
  projectId: "",
  priority: "MEDIUM" as Priority,
  status: "TODO" as Stage,
  dueDate: "",
};

function fmtDate(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function TasksClient({
  session,
  initialTasks,
  projects,
}: {
  session: Session;
  initialTasks: Task[];
  projects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const isOwner = session.user.role === "OWNER";
  const canEditTasks = !!session.user;
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyTask);
  const [saving, setSaving] = useState(false);

  const assignees = useMemo(() => {
    const map = new Map<string, { id: string; name: string; email: string }>();
    for (const task of tasks) for (const a of task.assignments) map.set(a.user.id, a.user);
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (projectFilter !== "all" && t.projectId !== projectFilter) return false;
      if (assigneeFilter !== "all" && !t.assignments.some((a) => a.user.id === assigneeFilter)) return false;
      if (q && !t.name.toLowerCase().includes(q.toLowerCase()) && !t.project.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [tasks, projectFilter, assigneeFilter, q]);

  const columns = useMemo(() => {
    const m = {} as Record<string, Task[]>;
    for (const s of STAGES) m[s.key] = [];
    for (const t of filtered) (m[t.status] ||= []).push(t);
    return m;
  }, [filtered]);

  const refresh = async () => {
    const res = await fetch("/api/tasks", { cache: "no-store" });
    if (res.ok) setTasks(await res.json());
  };

  const moveTask = async (taskId: string, status: Stage) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === status) return;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
    const res = await fetch(`/api/projects/${task.projectId}/tasks/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) { toast.error("Failed to move task"); await refresh(); }
  };

  const deleteTask = async (task: Task) => {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Failed to delete task"); return; }
    toast.success("Task deleted");
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    router.refresh();
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.projectId) { toast.error("Pick a project"); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${form.projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, priority: form.priority, status: form.status, dueDate: form.dueDate || null }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed to create task"); return; }
      toast.success("Task created");
      setOpen(false);
      setForm(emptyTask);
      await refresh();
      router.refresh();
    } catch { toast.error("Something went wrong"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {isOwner ? "All tasks across projects. Drag cards to move them." : "Your assigned tasks across projects."}
          </p>
        </div>
        {(isOwner || projects.length > 0) && (
          <Button onClick={() => { setForm(emptyTask); setOpen(true); }} className="shrink-0">
            <Plus className="mr-2 h-4 w-4" /> New task
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-1 lg:items-center">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks..." className="w-full lg:max-w-xs" />
          <Select value={projectFilter} onValueChange={(v) => setProjectFilter(v ?? "all")}>
            <SelectTrigger className="w-full lg:w-52">
              <SelectValue placeholder="All projects">{projectFilter === "all" ? "All projects" : (projects.find((p) => p.id === projectFilter)?.name ?? "All projects")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All projects</SelectItem>
              {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {isOwner && (
            <Select value={assigneeFilter} onValueChange={(v) => setAssigneeFilter(v ?? "all")}>
              <SelectTrigger className="w-full lg:w-52">
                <SelectValue placeholder="All users">{assigneeFilter === "all" ? "All users" : (assignees.find((u) => u.id === assigneeFilter)?.name ?? "All users")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All users</SelectItem>
                {assignees.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}{(u as any).role === "CLIENT" ? " (Client)" : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="flex rounded-lg border bg-muted/30 p-1 w-fit">
          <Button variant={view === "kanban" ? "secondary" : "ghost"} size="sm" onClick={() => setView("kanban")}>
            <LayoutGrid className="mr-1.5 h-4 w-4" /> Kanban
          </Button>
          <Button variant={view === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setView("list")}>
            <List className="mr-1.5 h-4 w-4" /> List
          </Button>
        </div>
      </div>

      {view === "kanban" ? (
        <div className="overflow-x-auto pb-2">
          <Kanban<Task>
            value={columns}
            onValueChange={(next) => {
              console.log("[kanban-ui] onValueChange", Object.keys(next).map(k=>k+":"+((next as any)[k]?.length??0)));
              const flat = STAGES.flatMap((s) => (next[s.key] || []).map((t) => ({ ...t, status: s.key })));
              setTasks((prev) => {
                const visibleIds = new Set(filtered.map((t) => t.id));
                const hidden = prev.filter((t) => !visibleIds.has(t.id));
                const prevById = new Map(prev.map((t) => [t.id, t.status]));
                for (const item of flat) {
                  const oldStatus = prevById.get(item.id);
                  if (oldStatus && oldStatus !== item.status) {
                    console.log("[kanban-ui] persist move", item.id, oldStatus, "->", item.status);
                    void fetch(`/api/projects/${item.projectId}/tasks/${item.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: item.status }) })
                      .then((r) => { if (!r.ok) console.error("[kanban-ui] persist failed", r.status); });
                  }
                }
                return [...hidden, ...flat];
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
                                        href={`/dashboard/projects/${t.projectId}/tasks/${t.id}`}
                                        className="block text-sm font-medium leading-5 hover:underline"
                                        onPointerDown={(e) => e.stopPropagation()}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {t.name}
                                      </Link>
                                      <Link
                                        href={`/dashboard/projects/${t.projectId}`}
                                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                                        onPointerDown={(e) => e.stopPropagation()}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <FolderKanban className="h-3 w-3" />
                                        <span className="truncate">{t.project.name}</span>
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
                                            <DropdownMenuItem onClick={() => deleteTask(t)} className="text-red-600 focus:text-red-600">
                                              <Trash2 className="mr-2 h-4 w-4" />Delete
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </div>
                                    )}
                                  </div>

                                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                    <Badge variant="outline" className={cn("text-[10px]", priorityBadge[t.priority])}>{t.priority}</Badge>
                                    <span className="text-[11px] text-muted-foreground">{t.percentComplete}%</span>
                                  </div>

                                  <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                    <span className="truncate">{t.assignments?.map((a) => a.user.name.split(" ")[0]).join(", ") || "Unassigned"}</span>
                                    {fmtDate(t.dueDate) && (
                                      <span className="inline-flex items-center gap-1 shrink-0">
                                        <Calendar className="h-3 w-3" />
                                        {fmtDate(t.dueDate)}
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
                const tItem = filtered.find((x) => x.id === value);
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
                    <TableHead>Project</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead>%</TableHead>
                    <TableHead>Assigned to</TableHead>
                    {canEditTasks && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={canEditTasks ? 8 : 7} className="py-10 text-center text-muted-foreground">No tasks found.</TableCell></TableRow>
                  ) : filtered.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">
                        <Link href={`/dashboard/projects/${t.projectId}/tasks/${t.id}`} className="hover:underline">{t.name}</Link>
                        {t.remarks && <div className="text-xs text-muted-foreground truncate max-w-[260px]">{t.remarks}</div>}
                      </TableCell>
                      <TableCell><Link href={`/dashboard/projects/${t.projectId}`} className="text-muted-foreground hover:text-foreground hover:underline">{t.project.name}</Link></TableCell>
                      <TableCell><Badge variant="outline" className={cn(priorityBadge[t.priority])}>{t.priority}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={cn(stageBadge[t.status])}>{STAGES.find((s) => s.key === t.status)?.label}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(t.dueDate) || "—"}</TableCell>
                      <TableCell className="tabular-nums">{t.percentComplete}%</TableCell>
                      <TableCell className="text-muted-foreground">{t.assignments?.map((a) => a.user.name).join(", ") || "—"}</TableCell>
                      {canEditTasks && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {STAGES.filter((s) => s.key !== t.status).map((s) => (
                                <DropdownMenuItem key={s.key} onClick={() => moveTask(t.id, s.key)}>Move to {s.label}</DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => deleteTask(t)} className="text-red-600 focus:text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" />Delete
                              </DropdownMenuItem>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>Create a task in a project.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createTask} className="space-y-4">
            <div className="space-y-2">
              <Label>Task name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Design homepage" />
            </div>
            <div className="space-y-2">
              <Label>Project *</Label>
              <Select value={form.projectId || "__none__"} onValueChange={(v) => setForm({ ...form, projectId: !v || v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select a project">{form.projectId ? (projects.find((p) => p.id === form.projectId)?.name ?? "Select a project") : "Select a project"}</SelectValue></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select a project</SelectItem>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Stage })}>
                  <SelectTrigger><SelectValue>{STAGES.find(s=>s.key===form.status)?.label ?? form.status}</SelectValue></SelectTrigger>
                  <SelectContent>{STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                  <SelectTrigger><SelectValue>{{LOW:"Low",MEDIUM:"Medium",HIGH:"High",URGENT:"Urgent"}[form.priority]}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Due date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Creating..." : "Create task"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
