"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";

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
  assignments: { user: { id: string; name: string; email: string } }[];
};

const STAGES: { key: Stage; label: string }[] = [
  { key: "TODO", label: "Todo" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "IN_MEETING", label: "In Meeting" },
  { key: "IN_REVIEW", label: "In Review" },
  { key: "COMPLETED", label: "Completed" },
];

export default function EditProjectClient({
  project,
  employees,
}: {
  project: Project;
  employees: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: project.name || "",
    clientName: project.clientName || "",
    phone: project.phone || "",
    ownerName: project.ownerName || "",
    reference: project.reference || "",
    stage: project.stage,
    amountRs: project.amountRs?.toString() || "",
    completed: project.completed,
    paymentStatus: project.paymentStatus,
    notes: project.notes || "",
    assigneeIds: project.assignments.map((a) => a.user.id),
  });

  const toggleAssignee = (id: string) => {
    setForm((f) => ({ ...f, assigneeIds: f.assigneeIds.includes(id) ? f.assigneeIds.filter((x) => x !== id) : [...f.assigneeIds, id] }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amountRs: form.amountRs === "" ? null : Number(form.amountRs),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update project");
        return;
      }
      toast.success("Project updated");
      router.push(`/dashboard/projects/${project.id}`);
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/projects/${project.id}`)} className="shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Edit project</h1>
          <p className="text-sm text-muted-foreground">Update details for <span className="text-foreground">{project.name}</span>.</p>
        </div>
      </div>

      <form onSubmit={save}>
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Project details</CardTitle>
            <CardDescription>These details are visible to users who can access this project.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Project name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Client name</Label>
                <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Owner name</Label>
                <Input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Reference</Label>
                <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Amount (Rs)</Label>
                <Input type="number" value={form.amountRs} onChange={(e) => setForm({ ...form, amountRs: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Stage</Label>
                <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: (v as Stage) || form.stage })}>
                  <SelectTrigger><SelectValue>{STAGES.find(s=>s.key===form.stage)?.label}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {STAGES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Payment status</Label>
                <Select value={form.paymentStatus} onValueChange={(v) => setForm({ ...form, paymentStatus: (v as PaymentStatus) || form.paymentStatus })}>
                  <SelectTrigger><SelectValue>{form.paymentStatus}</SelectValue></SelectTrigger>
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

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Assign employees</Label>
                <div className="grid gap-2 max-h-48 overflow-y-auto rounded-lg border p-3">
                  {employees.filter((u: any) => u.role !== "CLIENT").length === 0 ? (
                    <p className="text-sm text-muted-foreground">No employees available.</p>
                  ) : employees.filter((u: any) => u.role !== "CLIENT").map((emp) => (
                    <label key={emp.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.assigneeIds.includes(emp.id)} onChange={() => toggleAssignee(emp.id)} className="rounded border-input" />
                      <span className="truncate">{emp.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Assign client</Label>
                <div className="grid gap-2 max-h-48 overflow-y-auto rounded-lg border p-3">
                  {employees.filter((u: any) => u.role === "CLIENT").length === 0 ? (
                    <p className="text-sm text-muted-foreground">No clients available.</p>
                  ) : employees.filter((u: any) => u.role === "CLIENT").map((emp) => (
                    <label key={emp.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.assigneeIds.includes(emp.id)} onChange={() => toggleAssignee(emp.id)} className="rounded border-input" />
                      <span className="truncate">{emp.name}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Assigned client can see this project in their dashboard.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Saving..." : "Save changes"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push(`/dashboard/projects/${project.id}`)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
