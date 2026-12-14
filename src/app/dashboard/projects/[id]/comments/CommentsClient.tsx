"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import type { Session } from "next-auth";

type Comment = { id: string; userId: string | null; userName: string; userRole: string; body: string; createdAt: string | Date };

export default function CommentsClient({ session, project, initialComments }: { session: Session; project: { id: string; name: string }; initialComments: Comment[] }) {
  const router = useRouter();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const isOwner = session.user.role === "OWNER";

  const addComment = async () => {
    const text = body.trim();
    if (!text) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text }) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || "Failed"); return; }
      setComments((p) => [...p, data]);
      setBody("");
    } catch { toast.error("Something went wrong"); } finally { setSaving(false); }
  };

  const deleteComment = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${project.id}/comments/${id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Failed"); return; }
      setComments((p) => p.filter((c) => c.id !== id));
    } catch { toast.error("Something went wrong"); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/projects/${project.id}`)} className="shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Comments</h1>
          <p className="text-sm text-muted-foreground">{project.name}</p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6 py-5">
          <CardTitle className="text-base font-semibold">Project discussion</CardTitle>
          <CardDescription className="mt-1">Messages between the team and client.</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No comments yet.</p>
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
          <div className="flex gap-2 border-t pt-4">
            <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a comment..." onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addComment(); } }} />
            <Button onClick={addComment} disabled={saving || !body.trim()}>{saving ? "Posting..." : "Send"}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
