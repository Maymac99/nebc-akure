import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { getAttendanceSession, setAttendance, updateSessionCounts } from "@/lib/attendance.functions";
import { addVisitor, promoteVisitor } from "@/lib/visitors.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, Check, X, UserPlus, Crown } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/attendance/$id")({
  head: () => ({ meta: [{ title: "Mark attendance — Nebc Akure CRM" }] }),
  component: SessionPage,
});

function SessionPage() {
  const { id } = Route.useParams();
  const getFn = useServerFn(getAttendanceSession);
  const setFn = useServerFn(setAttendance);
  const countsFn = useServerFn(updateSessionCounts);
  const addVisitorFn = useServerFn(addVisitor);
  const promoteFn = useServerFn(promoteVisitor);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["attendance", id], queryFn: () => getFn({ data: { id } }) });
  const [q, setQ] = useState("");
  const [showDiaspora, setShowDiaspora] = useState(false);
  const [ftOpen, setFtOpen] = useState(false);
  const [ft, setFt] = useState({ full_name: "", address: "", gender: "", purpose: "", phone: "", email: "" });
  const [promoteFor, setPromoteFor] = useState<any | null>(null);

  // Counts (debounced auto-save).
  const [counts, setCounts] = useState({ adult_count: 0, youth_count: 0, teen_count: 0, children_count: 0, online_count: 0 });
  useEffect(() => {
    if (data?.session) {
      const s = data.session as any;
      setCounts({
        adult_count: s.adult_count ?? 0, youth_count: s.youth_count ?? 0,
        teen_count: s.teen_count ?? 0, children_count: s.children_count ?? 0,
        online_count: s.online_count ?? 0,
      });
    }
  }, [data?.session?.id]);
  useEffect(() => {
    if (!data?.session) return;
    const t = setTimeout(() => {
      countsFn({ data: { id, ...counts } }).catch((e) => toast.error(e.message));
    }, 600);
    return () => clearTimeout(t);
  }, [counts]);

  const mark = useMutation({
    mutationFn: (vars: { member_id?: string; visitor_id?: string; status: "present" | "absent" }) =>
      setFn({ data: { session_id: id, ...vars } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", id] });
      qc.invalidateQueries({ queryKey: ["attendance-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addFt = useMutation({
    mutationFn: () => addVisitorFn({ data: { ...ft, session_id: id, mark_present: true } }),
    onSuccess: () => {
      toast.success("First timer added & marked present");
      setFtOpen(false);
      setFt({ full_name: "", address: "", gender: "", purpose: "", phone: "", email: "" });
      qc.invalidateQueries({ queryKey: ["attendance", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const promote = useMutation({
    mutationFn: (v: any) => promoteFn({ data: {
      id: v.id, full_name: v.full_name,
      gender: (v.gender === "male" || v.gender === "female") ? v.gender : "unspecified",
      phone: v.phone, email: v.email, address: v.address,
    } }),
    onSuccess: () => {
      toast.success("Promoted to member");
      setPromoteFor(null);
      qc.invalidateQueries({ queryKey: ["attendance", id] });
      qc.invalidateQueries({ queryKey: ["members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    if (!s) return data.members;
    return data.members.filter((m) =>
      m.full_name.toLowerCase().includes(s) ||
      (m.phone ?? "").toLowerCase().includes(s) ||
      (m.unit ?? "").toLowerCase().includes(s) ||
      (m.department ?? "").toLowerCase().includes(s) ||
      (m.tags ?? []).some((t) => t.toLowerCase().includes(s))
    );
  }, [data, q]);

  if (isLoading || !data) return <div className="p-8 text-muted-foreground">Loading…</div>;

  const presentCount = Object.values(data.statusByMember).filter((v) => v === "present").length;
  const absentCount = Object.values(data.statusByMember).filter((v) => v === "absent").length;
  const visitorsPresent = Object.values(data.statusByVisitor).filter((v) => v === "present").length;
  const totalAttendance = presentCount + visitorsPresent + counts.adult_count + counts.youth_count + counts.teen_count + counts.children_count + counts.online_count;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link to="/attendance" className="text-xs text-muted-foreground inline-flex items-center gap-1 hover:underline"><ArrowLeft className="w-3 h-3"/>Back to sessions</Link>
          <h1 className="text-3xl font-bold mt-1">{data.session.title}</h1>
          <p className="text-muted-foreground">{new Date(data.session.occurs_on).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
        </div>
        <div className="flex gap-2">
          <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15">{presentCount + visitorsPresent} present</Badge>
          <Badge variant="secondary">{absentCount} absent</Badge>
          <Badge variant="outline">Total: {totalAttendance}</Badge>
        </div>
      </div>

      <Card className="p-5">
        <h3 className="font-semibold mb-3">Service summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {([
            ["adult_count", "Adult"],
            ["youth_count", "Youth"],
            ["teen_count", "Teenagers"],
            ["children_count", "Children"],
            ["online_count", "Online"],
          ] as const).map(([k, label]) => (
            <div key={k} className="space-y-1">
              <Label className="text-xs">{label}</Label>
              <Input type="number" min={0} value={counts[k]}
                onChange={(e) => setCounts({ ...counts, [k]: Math.max(0, Number(e.target.value) || 0) })}/>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Total includes marked-present members + visitors + the five counts above = <b>{totalAttendance}</b>.
        </p>
      </Card>

      <div className="flex gap-2 flex-wrap">
        <Button onClick={() => setFtOpen(true)}><UserPlus className="w-4 h-4 mr-2"/>Add first timer</Button>
        <Button variant="outline" onClick={() => setShowDiaspora((v) => !v)}>
          {showDiaspora ? "Hide" : "Show"} diaspora visitors ({data.diasporaMembers.length})
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/>
          <Input className="pl-9" placeholder="Search name, phone, unit, department…" value={q} onChange={(e) => setQ(e.target.value)}/>
        </div>
      </Card>

      <Card className="divide-y">
        {filtered.map((m) => {
          const status = data.statusByMember[m.id];
          return (
            <div key={m.id} className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30">
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{m.full_name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {[m.unit, m.department, m.phone].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant={status === "present" ? "default" : "outline"}
                  className={status === "present" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                  onClick={() => mark.mutate({ member_id: m.id, status: "present" })}
                  disabled={mark.isPending}
                >
                  <Check className="w-4 h-4 mr-1"/>Present
                </Button>
                <Button
                  size="sm"
                  variant={status === "absent" ? "destructive" : "outline"}
                  onClick={() => mark.mutate({ member_id: m.id, status: "absent" })}
                  disabled={mark.isPending}
                >
                  <X className="w-4 h-4 mr-1"/>Absent
                </Button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="p-8 text-center text-muted-foreground text-sm">No members match.</div>}
      </Card>

      {showDiaspora && (
        <div>
          <h3 className="font-semibold mb-2">Diaspora visitors</h3>
          <Card className="divide-y">
            {data.diasporaMembers.map((m) => {
              const status = data.statusByMember[m.id];
              return (
                <div key={m.id} className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{m.full_name} <Badge variant="outline" className="ml-2">diaspora</Badge></p>
                    <p className="text-xs text-muted-foreground truncate">{[m.unit, m.department, m.phone].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant={status === "present" ? "default" : "outline"}
                      className={status === "present" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                      onClick={() => mark.mutate({ member_id: m.id, status: "present" })}>
                      <Check className="w-4 h-4 mr-1"/>Present
                    </Button>
                    <Button size="sm" variant={status === "absent" ? "destructive" : "outline"}
                      onClick={() => mark.mutate({ member_id: m.id, status: "absent" })}>
                      <X className="w-4 h-4 mr-1"/>Absent
                    </Button>
                  </div>
                </div>
              );
            })}
            {data.diasporaMembers.length === 0 && <div className="p-6 text-center text-muted-foreground text-sm">No diaspora members.</div>}
          </Card>
        </div>
      )}

      <div>
        <h3 className="font-semibold mb-2">Visitors / non-members ({data.visitors.length})</h3>
        <Card className="divide-y">
          {data.visitors.map((v: any) => {
            const status = data.statusByVisitor[v.id];
            return (
              <div key={v.id} className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{v.full_name} <Badge variant="outline" className="ml-2">{v.status}</Badge></p>
                  <p className="text-xs text-muted-foreground truncate">{[v.phone, v.email, v.purpose].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant={status === "present" ? "default" : "outline"}
                    className={status === "present" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                    onClick={() => mark.mutate({ visitor_id: v.id, status: "present" })}>
                    <Check className="w-4 h-4 mr-1"/>Present
                  </Button>
                  <Button size="sm" variant={status === "absent" ? "destructive" : "outline"}
                    onClick={() => mark.mutate({ visitor_id: v.id, status: "absent" })}>
                    <X className="w-4 h-4 mr-1"/>Absent
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPromoteFor(v)}>
                    <Crown className="w-4 h-4 mr-1"/>Promote
                  </Button>
                </div>
              </div>
            );
          })}
          {data.visitors.length === 0 && <div className="p-6 text-center text-muted-foreground text-sm">No visitors yet. Use "Add first timer".</div>}
        </Card>
      </div>

      {/* Add first-timer dialog */}
      <Dialog open={ftOpen} onOpenChange={setFtOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add first timer</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Full name *</Label><Input value={ft.full_name} onChange={(e) => setFt({ ...ft, full_name: e.target.value })}/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Gender</Label>
                <Select value={ft.gender} onValueChange={(v) => setFt({ ...ft, gender: v })}>
                  <SelectTrigger><SelectValue placeholder="Select"/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="unspecified">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Phone</Label><Input value={ft.phone} onChange={(e) => setFt({ ...ft, phone: e.target.value })}/></div>
            </div>
            <div><Label>Email</Label><Input type="email" value={ft.email} onChange={(e) => setFt({ ...ft, email: e.target.value })}/></div>
            <div><Label>Address</Label><Textarea rows={2} value={ft.address} onChange={(e) => setFt({ ...ft, address: e.target.value })}/></div>
            <div><Label>Purpose of visit</Label><Textarea rows={2} value={ft.purpose} onChange={(e) => setFt({ ...ft, purpose: e.target.value })}/></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFtOpen(false)}>Cancel</Button>
            <Button disabled={!ft.full_name || addFt.isPending} onClick={() => addFt.mutate()}>
              {addFt.isPending ? "Saving…" : "Add & mark present"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Promote dialog */}
      <Dialog open={!!promoteFor} onOpenChange={(o) => !o && setPromoteFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Promote {promoteFor?.full_name} to member</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Creates a member record and converts past attendance to count under that member.
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPromoteFor(null)}>Cancel</Button>
            <Button disabled={promote.isPending} onClick={() => promoteFor && promote.mutate(promoteFor)}>
              {promote.isPending ? "Promoting…" : "Promote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}