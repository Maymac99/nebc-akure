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
import { EmailBlockEditor } from "@/components/email-block-editor";
import type { EmailContent } from "@/lib/email-blocks";
import { normalizeWait, describeWait, type WaitConfig } from "@/lib/wait-utils";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listWhatsAppGroups, sendWhatsAppTest } from "@/lib/whatsapp.functions";
import { toast } from "sonner";

type NodeData = Record<string, any>;

const nodeStyles: Record<string, { bg: string; icon: any; label: string }> = {
  trigger: { bg: "bg-primary text-primary-foreground", icon: Cake, label: "Trigger" },
  wait: { bg: "bg-chart-3/20 text-chart-3", icon: Timer, label: "Wait" },
  sms: { bg: "bg-chart-2/20 text-chart-2", icon: MessageSquare, label: "Send SMS" },
  email: { bg: "bg-chart-1/20 text-chart-1", icon: Mail, label: "Send Email" },
  telegram: { bg: "bg-chart-5/20 text-chart-5", icon: Send, label: "Send Telegram" },
  whatsapp: { bg: "bg-emerald-50 text-emerald-600", icon: MessageSquare, label: "Send WhatsApp" }, // NEW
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
        {type === "wait" && describeWait(normalizeWait(data))}
        {type === "sms" && truncate((data as any)?.message)}
        {type === "email" && truncate((data as any)?.subject)}
        {type === "telegram" && truncate((data as any)?.html)}
        {type === "whatsapp" && truncate((data as any)?.html)}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function truncate(s?: string) {
  if (!s) return "Click to configure";
  return s.length > 60 ? s.slice(0, 60) + "…" : s;
}

const nodeTypes = { trigger: NodeCard, wait: NodeCard, sms: NodeCard, email: NodeCard, telegram: NodeCard, whatsapp:NodeCard };

export type AutomationDraft = {
  id?: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  trigger_kind: "birthday" | "anniversary" | "tag_added" | "tag_removed" | "member_joined" | "custom";
  trigger_condition?: string | null; // For tag names or custom conditions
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

  const addNode = (type: "wait" | "sms" | "email" | "telegram" | "whatsapp") => {
    const id = `n_${Math.random().toString(36).slice(2, 9)}`;
    const defaults: Record<string, NodeData> = {
      wait: { kind: "duration", minutes: 60 },
      sms: { message: "Happy Birthday, {{title}} {{first_name}}! May God bless you abundantly." },
      email: {
        subject: "Happy Birthday, {{first_name}}!",
        preheader: "We celebrate you today!",
        blocks: [
          { id: "b1", type: "heading", text: "Happy Birthday, {{first_name}}!", level: 1, align: "center", color: "#111111" },
          { id: "b2", type: "text", text: "May this new year of your life be filled with God's grace and blessing." },
          { id: "b3", type: "spacer", height: 16 },
          { id: "b4", type: "button", text: "Visit our church", href: "https://example.com", align: "center" },
        ],
      },
      telegram: { html: "🎉 <b>Birthday</b>\nName: {{full_name}}" },
      whatsapp: { html: "🎉 Birthday\nName: {{full_name}}", target_kind: "member" }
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
    <div className="flex h-[calc(100vh-0px)] relative">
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
                <SelectItem value="tag_added">Tag Added</SelectItem>
                <SelectItem value="tag_removed">Tag removed</SelectItem>
                <SelectItem value="member_joined">New Member</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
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
            <Button size="sm" variant="outline" onClick={() => addNode("whatsapp")}><Send className="w-4 h-4 mr-1"/>Whatsapp</Button>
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
            <WaitInspector value={normalizeWait(selected.data)} onChange={(v) => updateNodeData(v as any)}/>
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
          {selected.type === "whatsapp" && (
            <WhatsAppInspector data={selected.data as any} onChange={updateNodeData}/>
          )}
          {selected.type === "email" && (
            <p className="text-xs text-muted-foreground">Open the email editor below the canvas to design this message.</p>
          )}
        </div>
      )}

      {selected?.type === "email" && (
        <div className="absolute inset-x-0 bottom-0 top-1/2 bg-card border-t shadow-2xl overflow-hidden">
          <div className="px-3 py-2 border-b flex items-center justify-between bg-muted/40">
            <span className="text-sm font-medium">Email design</span>
            <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}><Trash2 className="w-4 h-4 mr-1"/>Close</Button>
          </div>
          <div className="p-3 h-[calc(100%-44px)] overflow-auto">
            <EmailBlockEditor
              value={(selected.data as EmailContent) ?? { blocks: [] }}
              onChange={(c: EmailContent) => updateNodeData(c as any)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function WaitInspector({ value, onChange }: { value: WaitConfig; onChange: (v: WaitConfig) => void }) {
  return (
    <div className="space-y-3">
      <Label>Wait type</Label>
      <Select value={value.kind} onValueChange={(k) => {
        if (k === "duration") onChange({ kind: "duration", minutes: 60 });
        else if (k === "time_of_day") onChange({ kind: "time_of_day", hour: 10, minute: 0 });
        else if (k === "days_at_time") onChange({ kind: "days_at_time", days: 1, hour: 10, minute: 0 });
        else onChange({ kind: "weekday_at_time", weekday: 0, hour: 10, minute: 0 });
      }}>
        <SelectTrigger><SelectValue/></SelectTrigger>
        <SelectContent>
          <SelectItem value="duration">Wait for duration</SelectItem>
          <SelectItem value="time_of_day">Wait until time of day</SelectItem>
          <SelectItem value="days_at_time">Wait N days, then time</SelectItem>
          <SelectItem value="weekday_at_time">Wait until weekday at time</SelectItem>
        </SelectContent>
      </Select>

      {value.kind === "duration" && (
        <>
          <Label>Minutes</Label>
          <Input type="number" min={1} value={value.minutes}
            onChange={(e) => onChange({ kind: "duration", minutes: Number(e.target.value) })}/>
          <p className="text-xs text-muted-foreground">60 = 1 hour, 1440 = 1 day.</p>
        </>
      )}
      {(value.kind === "time_of_day" || value.kind === "days_at_time" || value.kind === "weekday_at_time") && (
        <>
          {value.kind === "days_at_time" && (
            <>
              <Label>Days from now</Label>
              <Input type="number" min={0} value={(value as any).days}
                onChange={(e) => onChange({ ...value, days: Number(e.target.value) } as any)}/>
            </>
          )}
          {value.kind === "weekday_at_time" && (
            <>
              <Label>Weekday</Label>
              <Select value={String((value as any).weekday)} onValueChange={(v) => onChange({ ...value, weekday: Number(v) } as any)}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  {["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((d, i) => (
                    <SelectItem key={d} value={String(i)}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <Label>Time (Africa/Lagos)</Label>
          <Input type="time" value={`${String((value as any).hour).padStart(2,"0")}:${String((value as any).minute).padStart(2,"0")}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              onChange({ ...value, hour: h, minute: m } as any);
            }}/>
        </>
      )}
      <p className="text-xs text-muted-foreground">{describeWait(value)}</p>
    </div>
  );
}

function WhatsAppInspector({ data, onChange }: { data: any; onChange: (patch: any) => void }) {
  const listGroupsFn = useServerFn(listWhatsAppGroups);
  const testFn = useServerFn(sendWhatsAppTest);
  const targetKind: "member" | "group" = data?.target_kind === "group" ? "group" : "member";
  const [testPhone, setTestPhone] = useState("");
  const [sending, setSending] = useState(false);

  const groupsQ = useQuery({
    queryKey: ["wa-groups"],
    queryFn: () => listGroupsFn(),
    enabled: targetKind === "group",
    retry: false,
  });

  const sendTest = async () => {
    setSending(true);
    try {
      const message = String(data?.html ?? "").replace(/\{\{first_name\}\}/g, "there").replace(/\{\{full_name\}\}/g, "Test User").replace(/\{\{title\}\}/g, "");
      if (targetKind === "group") {
        if (!data?.group_id) { toast.error("Pick a group first"); return; }
        await testFn({ data: { target: { kind: "group", value: data.group_id }, message } });
      } else {
        if (!testPhone) { toast.error("Enter a test phone number"); return; }
        await testFn({ data: { target: { kind: "phone", value: testPhone }, message } });
      }
      toast.success("WhatsApp test sent");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally { setSending(false); }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label>Send to</Label>
        <Select value={targetKind} onValueChange={(v) => onChange({ target_kind: v, ...(v === "member" ? { group_id: null, group_name: null } : {}) })}>
          <SelectTrigger><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="member">Member's number</SelectItem>
            <SelectItem value="group">WhatsApp group</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {targetKind === "group" && (
        <div className="space-y-2">
          <Label>Group</Label>
          <Select
            value={data?.group_id ?? ""}
            onValueChange={(v) => {
              const g = (groupsQ.data ?? []).find((x) => x.id === v);
              onChange({ group_id: v, group_name: g?.name ?? v });
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder={groupsQ.isLoading ? "Loading groups…" : groupsQ.error ? "Failed to load" : "Pick a group"}/>
            </SelectTrigger>
            <SelectContent>
              {(groupsQ.data ?? []).map((g) => (
                <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {groupsQ.error && <p className="text-xs text-destructive">{(groupsQ.error as Error).message}</p>}
        </div>
      )}
      <div className="space-y-2">
        <Label>Message</Label>
        <Textarea rows={8} value={data?.html ?? ""} onChange={(e) => onChange({ html: e.target.value })}/>
        <p className="text-xs text-muted-foreground">Plain text. HTML tags are stripped before sending.</p>
      </div>
      <div className="border-t pt-3 space-y-2">
        <Label>Send a test</Label>
        {targetKind === "member" && (
          <Input placeholder="Test phone (e.g. 08137729634)" value={testPhone} onChange={(e) => setTestPhone(e.target.value)}/>
        )}
        <Button size="sm" variant="outline" disabled={sending} onClick={sendTest} className="w-full">
          {sending ? "Sending…" : "Send test message"}
        </Button>
      </div>
    </div>
  );
}
