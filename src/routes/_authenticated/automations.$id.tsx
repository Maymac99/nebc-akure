import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAutomation, upsertAutomation, testRunAutomation } from "@/lib/automations.functions";
import { listMembers } from "@/lib/members.functions";
import { AutomationBuilder, type AutomationDraft } from "@/components/automation-builder";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/automations/$id")({
  head: () => ({ meta: [{ title: "Edit automation — Nebc Akure CRM" }] }),
  component: AutomationEditor,
});

function AutomationEditor() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getAutomation);
  const saveFn = useServerFn(upsertAutomation);
  const testFn = useServerFn(testRunAutomation);
  const listMembersFn = useServerFn(listMembers);
  const { data, isLoading } = useQuery({ queryKey: ["automation", id], queryFn: () => getFn({ data: { id } }) });
  const { data: members } = useQuery({ queryKey: ["members"], queryFn: () => listMembersFn() });
  const [testOpen, setTestOpen] = useState(false);
  const [memberQuery, setMemberQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);

  const filteredMembers = useMemo(() => {
    const s = memberQuery.trim().toLowerCase();
    const all = members ?? [];
    if (!s) return all.slice(0, 50);
    return all.filter((m: any) =>
      m.full_name?.toLowerCase().includes(s) ||
      (m.phone ?? "").toLowerCase().includes(s) ||
      (m.email ?? "").toLowerCase().includes(s)
    ).slice(0, 50);
  }, [members, memberQuery]);

  const save = useMutation({
    mutationFn: (a: AutomationDraft) => saveFn({ data: { ...a, id } as any }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["automations"] }); toast.success("Automation saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const testRun = useMutation({
    mutationFn: (member_id: string) => testFn({ data: { automation_id: id, member_id } }),
    onSuccess: (res: any) => {
      const run = res?.run;
      if (run?.status === "failed") {
        toast.error(`Test failed: ${run.last_error ?? "unknown error"}`);
      } else if (run?.status === "completed") {
        toast.success("Test completed successfully");
      } else if (run?.status === "running" && run?.resume_at) {
        toast.success(`Test running — next step at ${new Date(run.resume_at).toLocaleString()}`);
      } else {
        toast.success("Test run queued — check Run history");
      }
      qc.invalidateQueries({ queryKey: ["runs"] });
      qc.invalidateQueries({ queryKey: ["upcoming-runs"] });
      setTestOpen(false);
      setPickedId(null);
    },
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
        <div className="ml-auto">
          <Button size="sm" variant="outline" onClick={() => setTestOpen(true)}>
            <Play className="w-4 h-4 mr-1"/>Test automation
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <AutomationBuilder initial={initial} onSave={(a) => save.mutate(a)} saving={save.isPending} />
      </div>

      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Test automation with a member</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Runs this automation immediately against the selected member.
              Save your changes first — the test uses the saved version.
            </p>
            <div>
              <Label>Search member</Label>
              <Input placeholder="Name, phone, email…" value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} />
            </div>
            <div className="max-h-64 overflow-y-auto border rounded-md divide-y">
              {filteredMembers.length === 0 && (
                <div className="p-3 text-xs text-muted-foreground">No members.</div>
              )}
              {filteredMembers.map((m: any) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPickedId(m.id)}
                  className={`w-full text-left p-2 text-sm hover:bg-muted/50 ${pickedId === m.id ? "bg-muted" : ""}`}
                >
                  <div className="font-medium">{m.full_name}</div>
                  <div className="text-xs text-muted-foreground">{m.phone ?? "—"} • {m.email ?? "—"}</div>
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTestOpen(false)}>Cancel</Button>
            <Button
              onClick={() => pickedId && testRun.mutate(pickedId)}
              disabled={!pickedId || testRun.isPending}
            >
              {testRun.isPending ? "Running…" : "Run test"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}