import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAutomations, deleteAutomation, upsertAutomation } from "@/lib/automations.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Workflow, Cake, Heart } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/automations/")({
  head: () => ({ meta: [{ title: "Automations — Nebc Akure CRM" }] }),
  component: AutomationsPage,
});

function AutomationsPage() {
  const navigate = useNavigate();
  const listFn = useServerFn(listAutomations);
  const delFn = useServerFn(deleteAutomation);
  const saveFn = useServerFn(upsertAutomation);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["automations"], queryFn: () => listFn() });

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["automations"] }); toast.success("Deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: (a: any) => saveFn({ data: { ...a, enabled: !a.enabled } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automations"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const create = async () => {
    const out = await saveFn({ data: {
      name: "Untitled automation",
      enabled: false,
      trigger_kind: "birthday",
      trigger_offset_days: 0,
      graph: { nodes: [{ id: "trigger", type: "trigger", position: { x: 250, y: 50 }, data: {} }], edges: [] },
    }});
    navigate({ to: "/automations/$id", params: { id: out.id } });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Automations</h1>
          <p className="text-muted-foreground">Birthday and anniversary message workflows.</p>
        </div>
        <Button onClick={create}><Plus className="w-4 h-4 mr-2"/>New automation</Button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {!isLoading && data?.length === 0 && (
        <Card className="p-12 text-center text-muted-foreground">
          <Workflow className="w-10 h-10 mx-auto mb-3 opacity-50"/>
          <p>No automations yet. Create one to start sending celebration messages.</p>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data?.map((a) => (
          <Card key={a.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between">
              <Link to="/automations/$id" params={{ id: a.id }} className="flex-1">
                <div className="flex items-center gap-2">
                  {a.trigger_kind === "birthday" ? <Cake className="w-4 h-4 text-chart-2"/> : <Heart className="w-4 h-4 text-chart-5"/>}
                  <h3 className="font-semibold hover:underline">{a.name}</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {a.trigger_kind === "birthday" ? "Birthday" : "Anniversary"} • {offsetLabel(a.trigger_offset_days)}
                </p>
              </Link>
              <div className="flex items-center gap-2">
                <Switch checked={a.enabled} onCheckedChange={() => toggle.mutate(a)} />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Badge variant={a.enabled ? "default" : "secondary"}>{a.enabled ? "Active" : "Paused"}</Badge>
              <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete "${a.name}"?`)) del.mutate(a.id); }}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function offsetLabel(d: number) {
  if (d === 0) return "on the day";
  if (d < 0) return `${Math.abs(d)} day${d === -1 ? "" : "s"} before`;
  return `${d} day${d === 1 ? "" : "s"} after`;
}