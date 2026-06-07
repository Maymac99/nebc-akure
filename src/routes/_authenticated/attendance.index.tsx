import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  listAttendanceSessions,
  upsertAttendanceSession,
  deleteAttendanceSession,
  getAttendanceStats,
} from "@/lib/attendance.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Trash2, ClipboardList, BarChart3 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/attendance/")({
  head: () => ({ meta: [{ title: "Attendance — Nebc Akure CRM" }] }),
  component: AttendanceIndex,
});

function AttendanceIndex() {
  const listFn = useServerFn(listAttendanceSessions);
  const saveFn = useServerFn(upsertAttendanceSession);
  const delFn = useServerFn(deleteAttendanceSession);
  const statsFn = useServerFn(getAttendanceStats);
  const qc = useQueryClient();
  const { data: sessions, isLoading } = useQuery({ queryKey: ["attendance-sessions"], queryFn: () => listFn() });
  const { data: stats } = useQuery({ queryKey: ["attendance-stats"], queryFn: () => statsFn() });

  const [open, setOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ title: "", occurs_on: today, notes: "" });

  const save = useMutation({
    mutationFn: () => saveFn({ data: { title: form.title, occurs_on: form.occurs_on, notes: form.notes || null } }),
    onSuccess: () => {
      toast.success("Session created");
      setOpen(false);
      setForm({ title: "", occurs_on: today, notes: "" });
      qc.invalidateQueries({ queryKey: ["attendance-sessions"] });
      qc.invalidateQueries({ queryKey: ["attendance-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Session deleted");
      qc.invalidateQueries({ queryKey: ["attendance-sessions"] });
      qc.invalidateQueries({ queryKey: ["attendance-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Attendance</h1>
          <p className="text-muted-foreground">Track who attends each service or event.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2"/>New session</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New attendance session</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1"><Label>Title</Label>
                <Input placeholder="Sunday Service" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/></div>
              <div className="space-y-1"><Label>Date</Label>
                <Input type="date" value={form.occurs_on} onChange={(e) => setForm({ ...form, occurs_on: e.target.value })}/></div>
              <div className="space-y-1"><Label>Notes (optional)</Label>
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}/></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button disabled={!form.title || !form.occurs_on || save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? "Saving…" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions"><ClipboardList className="w-4 h-4 mr-2"/>Sessions</TabsTrigger>
          <TabsTrigger value="reports"><BarChart3 className="w-4 h-4 mr-2"/>Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <Card className="divide-y">
            {isLoading && <div className="p-8 text-center text-muted-foreground">Loading…</div>}
            {!isLoading && (sessions ?? []).length === 0 && (
              <div className="p-12 text-center text-muted-foreground">No sessions yet. Click "New session" to start.</div>
            )}
            {(sessions ?? []).map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between hover:bg-muted/30">
                <Link to="/attendance/$id" params={{ id: s.id }} className="flex-1">
                  <p className="font-medium">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(s.occurs_on).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" })}</p>
                </Link>
                <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete "${s.title}"?`)) del.mutate(s.id); }}>
                  <Trash2 className="w-4 h-4 text-destructive"/>
                </Button>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">Total sessions</p>
              <p className="text-3xl font-bold mt-1">{stats?.totalSessions ?? "—"}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">Avg attendance / session</p>
              <p className="text-3xl font-bold mt-1">
                {stats?.perSession?.length
                  ? Math.round(stats.perSession.reduce((a, s) => a + s.present, 0) / stats.perSession.length)
                  : "—"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">Members tracked</p>
              <p className="text-3xl font-bold mt-1">{stats?.perMember?.length ?? "—"}</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold mb-3">Recent sessions</h3>
              <div className="space-y-2 max-h-96 overflow-auto">
                {(stats?.perSession ?? []).map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-sm border-b last:border-0 py-2">
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{new Date(s.occurs_on).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-emerald-600">{s.present} present</p>
                      {s.absent > 0 && <p className="text-xs text-muted-foreground">{s.absent} absent</p>}
                    </div>
                  </div>
                ))}
                {(stats?.perSession ?? []).length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold mb-3">Member attendance %</h3>
              <div className="space-y-2 max-h-96 overflow-auto">
                {(stats?.perMember ?? []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-sm border-b last:border-0 py-2">
                    <p className="font-medium">{m.full_name}</p>
                    <div className="text-right">
                      <p className="font-semibold">{m.pct}%</p>
                      <p className="text-xs text-muted-foreground">{m.present} / {m.total}</p>
                    </div>
                  </div>
                ))}
                {(stats?.perMember ?? []).length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}