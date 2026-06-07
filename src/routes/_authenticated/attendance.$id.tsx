import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { getAttendanceSession, setAttendance } from "@/lib/attendance.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, Check, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/attendance/$id")({
  head: () => ({ meta: [{ title: "Mark attendance — Nebc Akure CRM" }] }),
  component: SessionPage,
});

function SessionPage() {
  const { id } = Route.useParams();
  const getFn = useServerFn(getAttendanceSession);
  const setFn = useServerFn(setAttendance);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["attendance", id], queryFn: () => getFn({ data: { id } }) });
  const [q, setQ] = useState("");

  const mark = useMutation({
    mutationFn: (vars: { member_id: string; status: "present" | "absent" }) =>
      setFn({ data: { session_id: id, ...vars } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", id] });
      qc.invalidateQueries({ queryKey: ["attendance-stats"] });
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

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link to="/attendance" className="text-xs text-muted-foreground inline-flex items-center gap-1 hover:underline"><ArrowLeft className="w-3 h-3"/>Back to sessions</Link>
          <h1 className="text-3xl font-bold mt-1">{data.session.title}</h1>
          <p className="text-muted-foreground">{new Date(data.session.occurs_on).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
        </div>
        <div className="flex gap-2">
          <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15">{presentCount} present</Badge>
          <Badge variant="secondary">{absentCount} absent</Badge>
          <Badge variant="outline">{data.members.length - presentCount - absentCount} unmarked</Badge>
        </div>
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
    </div>
  );
}