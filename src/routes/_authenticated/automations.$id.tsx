import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAutomation, upsertAutomation } from "@/lib/automations.functions";
import { AutomationBuilder, type AutomationDraft } from "@/components/automation-builder";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/automations/$id")({
  head: () => ({ meta: [{ title: "Edit automation — Nebc Akure CRM" }] }),
  component: AutomationEditor,
});

function AutomationEditor() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getFn = useServerFn(getAutomation);
  const saveFn = useServerFn(upsertAutomation);
  const { data, isLoading } = useQuery({ queryKey: ["automation", id], queryFn: () => getFn({ data: { id } }) });

  const save = useMutation({
    mutationFn: (a: AutomationDraft) => saveFn({ data: { ...a, id } as any }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["automations"] }); toast.success("Automation saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !data) return <div className="p-8 text-muted-foreground">Loading…</div>;

  const initial: AutomationDraft = {
    id: data.id,
    name: data.name,
    description: data.description,
    enabled: data.enabled,
    trigger_kind: data.trigger_kind as "birthday" | "anniversary",
    trigger_offset_days: data.trigger_offset_days,
    graph: (data.graph as any) ?? { nodes: [], edges: [] },
  };

  return (
    <div className="flex flex-col h-screen">
      <div className="px-4 py-2 border-b flex items-center gap-2 bg-card">
        <Link to="/automations"><Button size="sm" variant="ghost"><ArrowLeft className="w-4 h-4 mr-1"/>Back</Button></Link>
        <span className="text-sm text-muted-foreground">Editing: {data.name}</span>
      </div>
      <div className="flex-1 overflow-hidden">
        <AutomationBuilder initial={initial} onSave={(a) => save.mutate(a)} saving={save.isPending} />
      </div>
    </div>
  );
}