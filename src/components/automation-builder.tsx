import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ReactFlow, Background, Controls, MiniMap, addEdge,
  applyNodeChanges, applyEdgeChanges, Handle, Position,
  type Node, type Edge, type NodeChange, type EdgeChange, type Connection, type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Cake, Heart, Timer, MessageSquare, Mail, Send, Plus, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

type NodeData = Record<string, any>;

const nodeStyles: Record<string, { bg: string; icon: any; label: string }> = {
  trigger: { bg: "bg-primary text-primary-foreground", icon: Cake, label: "Trigger" },
  wait: { bg: "bg-chart-3/20 text-chart-3", icon: Timer, label: "Wait" },
  sms: { bg: "bg-chart-2/20 text-chart-2", icon: MessageSquare, label: "Send SMS" },
  email: { bg: "bg-chart-1/20 text-chart-1", icon: Mail, label: "Send Email" },
  telegram: { bg: "bg-chart-5/20 text-chart-5", icon: Send, label: "Send Telegram" },
};

function NodeCard({ id, type, data, selected }: NodeProps) {
  const style = nodeStyles[type as string] ?? nodeStyles.wait;
  const Icon = style.icon;
  const isTrigger = type === "trigger";
  return (
    <div className={`rounded-xl border-2 ${selected ? "border-primary" : "border-border"} bg-card shadow-sm w-56 overflow-hidden`}>
      {!isTrigger && <Handle type="target" position={Position.Top} />}
      <div className={`px-3 py-2 flex items-center gap-2 ${style.bg}`}>
        <Icon className="w-4 h-4"/>
        <span className="font-medium text-sm">{style.label}</span>
      </div>
      <div className="p-3 text-xs text-muted-foreground">
        {type === "trigger" && "Configure trigger in the side panel"}
        {type === "wait" && (data as any)?.minutes !== undefined && `Wait ${formatWait((data as any).minutes)}`}
        {type === "sms" && truncate((data as any)?.message)}
        {type === "email" && truncate((data as any)?.subject)}
        {type === "telegram" && truncate((data as any)?.html)}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function truncate(s?: string) {
  if (!s) return "Click to configure";
  return s.length > 60 ? s.slice(0, 60) + "…" : s;
}
function formatWait(min: number) {
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.round(min / 60)} hr`;
  return `${Math.round(min / 1440)} day(s)`;
}

const nodeTypes = { trigger: NodeCard, wait: NodeCard, sms: NodeCard, email: NodeCard, telegram: NodeCard };

export type AutomationDraft = {
  id?: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  trigger_kind: "birthday" | "anniversary";
  trigger_offset_days: number;
  graph: { nodes: Node[]; edges: Edge[] };
};

export function AutomationBuilder({
  initial,
  onSave,
  saving,
}: { initial: AutomationDraft; onSave: (a: AutomationDraft) => void; saving: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [nodes, setNodes] = useState<Node[]>(initial.graph.nodes ?? []);
  const [edges, setEdges] = useState<Edge[]>(initial.graph.edges ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => { setDraft(initial); setNodes(initial.graph.nodes); setEdges(initial.graph.edges); }, [initial.id]);

  const selected = useMemo(() => nodes.find((n) => n.id === selectedId) ?? null, [nodes, selectedId]);

  const onNodesChange = useCallback((c: NodeChange[]) => setNodes((ns) => applyNodeChanges(c, ns)), []);
  const onEdgesChange = useCallback((c: EdgeChange[]) => setEdges((es) => applyEdgeChanges(c, es)), []);
  const onConnect = useCallback((c: Connection) => setEdges((es) => addEdge({ ...c, animated: true }, es)), []);

  const addNode = (type: "wait" | "sms" | "email" | "telegram") => {
    const id = `n_${Math.random().toString(36).slice(2, 9)}`;
    const defaults: Record<string, NodeData> = {
      wait: { minutes: 60 },
      sms: { message: "Happy Birthday, {{title}} {{first_name}}! May God bless you abundantly." },
      email: { subject: "Happy Birthday, {{first_name}}!", html: "<p>We celebrate you today, {{full_name}}!</p>", plainText: "We celebrate you today, {{full_name}}!" },
      telegram: { html: "🎉 <b>Birthday</b>\nName: {{full_name}}" },
    };
    const x = 250 + Math.random() * 100;
    const y = 200 + nodes.length * 120;
    setNodes((ns) => [...ns, { id, type, position: { x, y }, data: defaults[type] }]);
  };

  const deleteSelected = () => {
    if (!selectedId || selectedId === "trigger") return;
    setNodes((ns) => ns.filter((n) => n.id !== selectedId));
    setEdges((es) => es.filter((e) => e.source !== selectedId && e.target !== selectedId));
    setSelectedId(null);
  };

  const updateNodeData = (patch: NodeData) => {
    if (!selectedId) return;
    setNodes((ns) => ns.map((n) => n.id === selectedId ? { ...n, data: { ...n.data, ...patch } } : n));
  };

  const save = () => onSave({ ...draft, graph: { nodes, edges } });

  return (
    <div className="flex h-[calc(100vh-0px)]">
      <div className="w-72 border-r bg-card p-4 space-y-4 overflow-y-auto">
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}/>
          </div>
          <div className="flex items-center justify-between">
            <Label>Active</Label>
            <Switch checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })}/>
          </div>
          <div className="space-y-2">
            <Label>Trigger</Label>
            <Select value={draft.trigger_kind} onValueChange={(v) => setDraft({ ...draft, trigger_kind: v as any })}>
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="birthday">Birthday</SelectItem>
                <SelectItem value="anniversary">Wedding anniversary</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>When (days offset)</Label>
            <Input type="number" min={-30} max={30} value={draft.trigger_offset_days}
              onChange={(e) => setDraft({ ...draft, trigger_offset_days: Number(e.target.value) })}/>
            <p className="text-xs text-muted-foreground">Negative = before, 0 = on the day, positive = after.</p>
          </div>
        </div>

        <div className="border-t pt-4 space-y-2">
          <Label>Add step</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline" onClick={() => addNode("wait")}><Timer className="w-4 h-4 mr-1"/>Wait</Button>
            <Button size="sm" variant="outline" onClick={() => addNode("sms")}><MessageSquare className="w-4 h-4 mr-1"/>SMS</Button>
            <Button size="sm" variant="outline" onClick={() => addNode("email")}><Mail className="w-4 h-4 mr-1"/>Email</Button>
            <Button size="sm" variant="outline" onClick={() => addNode("telegram")}><Send className="w-4 h-4 mr-1"/>Telegram</Button>
          </div>
        </div>

        <Button className="w-full" onClick={save} disabled={saving}>
          <Save className="w-4 h-4 mr-2"/>{saving ? "Saving…" : "Save automation"}
        </Button>

        <p className="text-xs text-muted-foreground border-t pt-3">
          Merge tags: <code className="bg-muted px-1 rounded">{"{{first_name}}"}</code>, <code className="bg-muted px-1 rounded">{"{{full_name}}"}</code>, <code className="bg-muted px-1 rounded">{"{{title}}"}</code>
        </p>
      </div>

      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, n) => setSelectedId(n.id)}
          onPaneClick={() => setSelectedId(null)}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap pannable />
        </ReactFlow>
      </div>

      {selected && (
        <div className="w-96 border-l bg-card p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <Badge>{selected.type}</Badge>
            {selected.id !== "trigger" && (
              <Button size="sm" variant="ghost" onClick={deleteSelected}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            )}
          </div>
          {selected.type === "trigger" && (
            <p className="text-sm text-muted-foreground">
              Configure the trigger details in the left panel. Connect this node to your first step.
            </p>
          )}
          {selected.type === "wait" && (
            <div className="space-y-2">
              <Label>Wait (minutes)</Label>
              <Input type="number" min={1} value={(selected.data as any).minutes ?? 60}
                onChange={(e) => updateNodeData({ minutes: Number(e.target.value) })}/>
              <p className="text-xs text-muted-foreground">60 = 1 hour, 1440 = 1 day.</p>
            </div>
          )}
          {selected.type === "sms" && (
            <div className="space-y-2">
              <Label>SMS message</Label>
              <Textarea rows={6} value={(selected.data as any).message ?? ""}
                onChange={(e) => updateNodeData({ message: e.target.value })}/>
              <p className="text-xs text-muted-foreground">Keep under 160 chars for single SMS billing.</p>
            </div>
          )}
          {selected.type === "telegram" && (
            <div className="space-y-2">
              <Label>Telegram (HTML)</Label>
              <Textarea rows={8} value={(selected.data as any).html ?? ""}
                onChange={(e) => updateNodeData({ html: e.target.value })}/>
              <p className="text-xs text-muted-foreground">Supports &lt;b&gt;, &lt;i&gt;, &lt;a href&gt;.</p>
            </div>
          )}
          {selected.type === "email" && (
            <Tabs defaultValue="design">
              <TabsList className="w-full">
                <TabsTrigger value="design" className="flex-1">Design</TabsTrigger>
                <TabsTrigger value="plain" className="flex-1">Plain text</TabsTrigger>
              </TabsList>
              <TabsContent value="design" className="space-y-2">
                <Label>Subject</Label>
                <Input value={(selected.data as any).subject ?? ""} onChange={(e) => updateNodeData({ subject: e.target.value })}/>
                <Label>HTML body</Label>
                <Textarea rows={14} className="font-mono text-xs" value={(selected.data as any).html ?? ""}
                  onChange={(e) => updateNodeData({ html: e.target.value })}/>
                <p className="text-xs text-muted-foreground">For the full drag-and-drop block editor open the dedicated email template editor (coming next iteration).</p>
              </TabsContent>
              <TabsContent value="plain" className="space-y-2">
                <Label>Plain text fallback</Label>
                <Textarea rows={10} value={(selected.data as any).plainText ?? ""}
                  onChange={(e) => updateNodeData({ plainText: e.target.value })}/>
              </TabsContent>
            </Tabs>
          )}
        </div>
      )}
    </div>
  );
}