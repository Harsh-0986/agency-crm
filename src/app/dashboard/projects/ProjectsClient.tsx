"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Plus, MoreHorizontal, LayoutGrid, List, Pencil, Trash2, FolderKanban } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "next-auth";

type Stage = "TODO" | "IN_PROGRESS" | "IN_MEETING" | "IN_REVIEW" | "COMPLETED";
type PaymentStatus = "PENDING" | "PARTIAL" | "PAID";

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
  paymentStatus: PaymentStatus;
  notes: string | null;
  createdAt: string | Date;
  assignments: { user: { id: string; name: string; email: string } }[];
  _count?: { tasks: number };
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

const paymentBadge: Record<PaymentStatus, string> = {
  PENDING: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900",
  PARTIAL: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
};

const emptyForm = {
  name: "",
  clientName: "",
  phone: "",
  ownerName: "",
  reference: "",
  stage: "TODO" as Stage,
  amountRs: "",
  completed: false,
  paymentStatus: "PENDING" as PaymentStatus,
  notes: "",
  assigneeIds: [] as string[],
};

export default function ProjectsClient({
  session,
  initialProjects,
  employees,
}: {
  session: Session;
  initialProjects: Project[];
  employees: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const isOwner = session.user.role === "OWNER";
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (res.ok) setProjects(await res.json());
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      clientName: p.clientName || "",
      phone: p.phone || "",
      ownerName: p.ownerName || "",
      reference: p.reference || "",
      stage: p.stage,
      amountRs: p.amountRs?.toString() || "",
      completed: p.completed,
      paymentStatus: p.paymentStatus,
      notes: p.notes || "",
      assigneeIds: p.assignments.map((a) => a.user.id),
    });
    setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        amountRs: form.amountRs === "" ? null : Number(form.amountRs),
      };
      const res = await fetch(editing ? `/api/projects/${editing.id}` : "/api/projects", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save project");
        return;
      }
      toast.success(editing ? "Project updated" : "Project created");
      setOpen(false);
      await refresh();
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this project? This will also delete its tasks.")) return;
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Failed to delete project"); return; }
    toast.success("Project deleted");
    await refresh();
    router.refresh();
  };

  const moveStage = async (p: Project, stage: Stage) => {
    const res = await fetch(`/api/projects/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    if (!res.ok) { toast.error("Failed to move project"); return; }
    await refresh();
  };

  const toggleAssignee = (id: string) => {
    setForm((f) => ({
      ...f,
      assigneeIds: f.assigneeIds.includes(id) ? f.assigneeIds.filter((x) => x !== id) : [...f.assigneeIds, id],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isOwner ? "Manage projects, assignments, and delivery stages." : "Projects assigned to you."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-1">
            <Button variant={view === "kanban" ? "secondary" : "ghost"} size="sm" onClick={() => setView("kanban")}>
              <LayoutGrid className="mr-1.5 h-4 w-4" /> Kanban
            </Button>
            <Button variant={view === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setView("list")}>
              <List className="mr-1.5 h-4 w-4" /> List
            </Button>
          </div>
          {isOwner && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> New project
            </Button>
          )}
        </div>
      </div>

      {view === "kanban" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((col) => {
            const items = projects.filter((p) => p.stage === col.key);
            return (
              <Card key={col.key} className="min-w-0">
                <CardHeader className="border-b pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm font-medium">{col.label}</CardTitle>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{items.length}</span>
                  </div>
                </CardHeader>
                <CardContent className="p-3 space-y-3 min-h-[120px]">
                  {items.length === 0 ? (
                    <p className="px-1 py-6 text-center text-xs text-muted-foreground">No projects</p>
                  ) : items.map((p) => (
                    <div key={p.id} className="rounded-xl border bg-card p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/dashboard/projects/${p.id}`} className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-5 hover:underline">{p.name}</p>
                          {p.clientName && <p className="mt-1 text-xs text-muted-foreground truncate">{p.clientName}</p>}
                        </Link>
                        {isOwner && (
                          <DropdownMenu>
                            <DropdownMenuTrigger>
                              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(p)}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {STAGES.filter(s => s.key !== p.stage).map(s => (
                                <DropdownMenuItem key={s.key} onClick={() => moveStage(p, s.key)}>Move to {s.label}</DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => remove(p.id)} className="text-red-600 focus:text-red-600"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className={cn("text-[10px]", paymentBadge[p.paymentStatus])}>{p.paymentStatus}</Badge>
                        {p.amountRs != null && <span className="text-[11px] text-muted-foreground tabular-nums">₹{p.amountRs.toLocaleString()}</span>}
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{p._count?.tasks ?? 0} tasks</span>
                        <span className="truncate max-w-[120px]">{p.assignments.map(a => a.user.name.split(" ")[0]).join(", ") || "Unassigned"}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Assigned</TableHead>
                    {isOwner && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.length === 0 ? (
                    <TableRow><TableCell colSpan={isOwner ? 8 : 7} className="py-10 text-center text-muted-foreground">No projects found.</TableCell></TableRow>
                  ) : projects.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        <Link href={`/dashboard/projects/${p.id}`} className="hover:underline">{p.name}</Link>
                        <div className="text-xs text-muted-foreground">{p._count?.tasks ?? 0} tasks</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.clientName || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{p.ownerName || "—"}</TableCell>
                      <TableCell><Badge variant="outline" className={cn(stageBadge[p.stage])}>{STAGES.find(s=>s.key===p.stage)?.label}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={cn(paymentBadge[p.paymentStatus])}>{p.paymentStatus}</Badge></TableCell>
                      <TableCell className="text-right tabular-nums">{p.amountRs != null ? `₹${p.amountRs.toLocaleString()}` : "—"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{p.assignments.map(a=>a.user.name.split(" ")[0]).join(", ") || "—"}</TableCell>
                      {isOwner && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger>
                              <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(p)}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => remove(p.id)} className="text-red-600 focus:text-red-600"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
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
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit project" : "New project"}</DialogTitle>
            <DialogDescription>{editing ? "Update project details and assignments." : "Create a project and assign team members."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Project name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Website redesign" />
              </div>
              <div className="space-y-2">
                <Label>Client name</Label>
                <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder="Acme Inc." />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91..." />
              </div>
              <div className="space-y-2">
                <Label>Owner name</Label>
                <Input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} placeholder="Owner / contact" />
              </div>
              <div className="space-y-2">
                <Label>Reference</Label>
                <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Referral / source" />
              </div>
              <div className="space-y-2">
                <Label>Amount (Rs)</Label>
                <Input type="number" value={form.amountRs} onChange={(e) => setForm({ ...form, amountRs: e.target.value })} placeholder="50000" />
              </div>
              <div className="space-y-2">
                <Label>Stage</Label>
                <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v as Stage })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Payment status</Label>
                <Select value={form.paymentStatus} onValueChange={(v) => setForm({ ...form, paymentStatus: v as PaymentStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any notes..." />
            </div>

            <div className="space-y-2">
              <Label>Assign employees</Label>
              <div className="grid gap-2 sm:grid-cols-2 max-h-40 overflow-y-auto rounded-lg border p-3">
                {employees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No employees available.</p>
                ) : employees.map((emp) => (
                  <label key={emp.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.assigneeIds.includes(emp.id)}
                      onChange={() => toggleAssignee(emp.id)}
                      className="rounded border-input"
                    />
                    <span className="truncate">{emp.name}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Assigned employees can view this project and its tasks.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create project"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
