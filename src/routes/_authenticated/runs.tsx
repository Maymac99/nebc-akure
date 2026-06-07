import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listRuns } from "@/lib/automations.functions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/runs")({
  head: () => ({ meta: [{ title: "Run history — Nebc Akure CRM" }] }),
  component: RunsPage,
});

function RunsPage() {
  const fn = useServerFn(listRuns);
  const { data, isLoading } = useQuery({ queryKey: ["runs"], queryFn: () => fn() });

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Run history</h1>
        <p className="text-muted-foreground">Last 100 automation runs.</p>
      </header>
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
    </div>
  );
}