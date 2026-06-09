import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listRuns, listUpcomingRuns, endRun, skipRunStep } from "@/lib/automations.functions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SkipForward, Square } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/runs")({
  head: () => ({ meta: [{ title: "Run history — Nebc Akure CRM" }] }),
  component: RunsPage,
});

function RunsPage() {
  const fn = useServerFn(listRuns);
  const upFn = useServerFn(listUpcomingRuns);
  const endFn = useServerFn(endRun);
  const skipFn = useServerFn(skipRunStep);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["runs"], queryFn: () => fn() });
  const { data: upcoming, isLoading: upLoading } = useQuery({
    queryKey: ["upcoming-runs"],
    queryFn: () => upFn(),
    refetchInterval: 15000,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["runs"] });
    qc.invalidateQueries({ queryKey: ["upcoming-runs"] });
  };
  const endMut = useMutation({
    mutationFn: (id: string) => endFn({ data: { id } }),
    onSuccess: () => { refresh(); toast.success("Run ended"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const skipMut = useMutation({
    mutationFn: (id: string) => skipFn({ data: { id } }),
    onSuccess: () => { refresh(); toast.success("Skipped to next step"); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Automation runs</h1>
        <p className="text-muted-foreground">Live queue and recent history.</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Upcoming (next 7 days)</h2>
        {upLoading && <p className="text-muted-foreground text-sm">Loading…</p>}
        {!upLoading && upcoming && upcoming.pending.length === 0 && upcoming.scheduled.length === 0 && upcoming.forecast.length === 0 && (
          <Card className="p-6 text-center text-muted-foreground text-sm">Nothing scheduled in the next 7 days.</Card>
        )}

        {upcoming && upcoming.pending.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">Pending now</p>
            {upcoming.pending.map((r: any) => (
              <Card key={r.id} className="p-4 flex items-center justify-between gap-4 mb-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{r.automations?.name ?? "Unknown"} → {r.members?.full_name ?? "Unknown member"}</p>
                  <p className="text-xs text-muted-foreground">Pending next tick{r.current_node_id ? ` • step ${r.current_node_id}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{r.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => skipMut.mutate(r.id)} disabled={skipMut.isPending}><SkipForward className="w-4 h-4 mr-1"/>Skip</Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (confirm("End this run?")) endMut.mutate(r.id); }} disabled={endMut.isPending}><Square className="w-4 h-4 mr-1 text-destructive"/>End</Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {upcoming && upcoming.scheduled.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2 mt-4">Scheduled (waiting)</p>
            {upcoming.scheduled.map((r: any) => (
              <Card key={r.id} className="p-4 flex items-center justify-between gap-4 mb-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{r.automations?.name ?? "Unknown"} → {r.members?.full_name ?? "Unknown member"}</p>
                  <p className="text-xs text-muted-foreground">Starts {new Date(r.resume_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">waiting</Badge>
                  <Button size="sm" variant="outline" onClick={() => skipMut.mutate(r.id)} disabled={skipMut.isPending}><SkipForward className="w-4 h-4 mr-1"/>Skip</Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (confirm("End this run?")) endMut.mutate(r.id); }} disabled={endMut.isPending}><Square className="w-4 h-4 mr-1 text-destructive"/>End</Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {upcoming && upcoming.forecast.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2 mt-4">Forecast (will auto-enqueue)</p>
            {upcoming.forecast.map((f: any, i: number) => (
              <Card key={i} className="p-4 flex items-center justify-between gap-4 mb-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{f.automation_name} → {f.member_name}</p>
                  <p className="text-xs text-muted-foreground">Will start {new Date(f.will_start_at).toLocaleString()} • {f.trigger_kind}</p>
                </div>
                <Badge variant="outline">forecast</Badge>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">History</h2>
      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {!isLoading && data?.length === 0 && (
        <Card className="p-12 text-center text-muted-foreground">No runs yet.</Card>
      )}
      <div className="space-y-3">
        {data?.map((r: any) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{r.automations?.name ?? "Unknown"} → {r.members?.full_name ?? "Unknown member"}</p>
                <p className="text-xs text-muted-foreground">
                  Started {new Date(r.started_at).toLocaleString()}{r.completed_at ? ` • Completed ${new Date(r.completed_at).toLocaleString()}` : ""}
                </p>
              </div>
              <Badge variant={r.status === "completed" ? "default" : r.status === "failed" ? "destructive" : "secondary"}>{r.status}</Badge>
            </div>
            {r.last_error && <p className="mt-2 text-sm text-destructive">{r.last_error}</p>}
            {r.automation_run_steps?.length > 0 && (
              <div className="mt-3 pl-4 border-l space-y-1">
                {r.automation_run_steps.map((s: any) => (
                  <div key={s.id} className="flex items-center gap-2 text-xs">
                    <Badge variant={s.status === "success" ? "default" : s.status === "failed" ? "destructive" : "secondary"} className="capitalize">{s.node_kind}</Badge>
                    <span className={s.status === "failed" ? "text-destructive" : "text-muted-foreground"}>{s.message ?? s.status}</span>
                    <span className="ml-auto text-muted-foreground">{new Date(s.executed_at).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
      </section>
    </div>
  );
}