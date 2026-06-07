import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { getCampaign, upsertCampaign, launchCampaign, cancelCampaign, previewAudience } from "@/lib/campaigns.functions";
import { listMembers } from "@/lib/members.functions";
import { getSettings } from "@/lib/settings.functions";
import { EmailBlockEditor } from "@/components/email-block-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save, Send, Calendar, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/campaigns/$id")({
  head: () => ({ meta: [{ title: "Edit campaign — Nebc Akure CRM" }] }),
  component: CampaignEditor,
});

type Audience = { mode: "all" | "tags" | "manual"; tags: string[]; include_ids: string[]; exclude_ids: string[] };

function CampaignEditor() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getCampaign);
  const saveFn = useServerFn(upsertCampaign);
  const launchFn = useServerFn(launchCampaign);
  const cancelFn = useServerFn(cancelCampaign);
  const previewFn = useServerFn(previewAudience);
  const listMembersFn = useServerFn(listMembers);
  const getSettingsFn = useServerFn(getSettings);

  const { data, isLoading } = useQuery({ queryKey: ["campaign", id], queryFn: () => getFn({ data: { id } }) });
  const { data: members } = useQuery({ queryKey: ["members"], queryFn: () => listMembersFn() });
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => getSettingsFn() });

  const [name, setName] = useState("");
  const [content, setContent] = useState<any>({});
  const [fromName, setFromName] = useState<string>("");
  const [audience, setAudience] = useState<Audience>({ mode: "all", tags: [], include_ids: [], exclude_ids: [] });
  const [audienceCount, setAudienceCount] = useState<number | null>(null);
  const [scheduledAt, setScheduledAt] = useState<string>("");

  useEffect(() => {
    if (!data?.campaign) return;
    setName(data.campaign.name);
    setContent(data.campaign.content ?? {});
    setFromName((data.campaign as any).from_name ?? "");
    setAudience(data.campaign.audience as Audience);
    setScheduledAt(data.campaign.scheduled_at ? new Date(data.campaign.scheduled_at).toISOString().slice(0, 16) : "");
  }, [data?.campaign?.id]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    (members ?? []).forEach((m: any) => (m.tags ?? []).forEach((t: string) => s.add(t)));
    return Array.from(s).sort();
  }, [members]);

  const channel = data?.campaign?.channel as "sms" | "email" | undefined;
  const status = data?.campaign?.status;
  const locked = status === "sending" || status === "completed";

  const save = useMutation({
    mutationFn: () => saveFn({ data: {
      id, name, channel: channel!, content, audience,
      from_name: fromName || null,
      scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
    } as any }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign", id] }); qc.invalidateQueries({ queryKey: ["campaigns"] }); toast.success("Saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendNow = useMutation({
    mutationFn: async () => {
      await save.mutateAsync();
      return launchFn({ data: { id, mode: "now" } });
    },
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["campaign", id] }); toast.success(`Sending to ${r.recipients} recipients`); },
    onError: (e: Error) => toast.error(e.message),
  });

  const schedule = useMutation({
    mutationFn: async () => {
      if (!scheduledAt) throw new Error("Pick a send time first");
      await save.mutateAsync();
      return launchFn({ data: { id, mode: "schedule", scheduled_at: new Date(scheduledAt).toISOString() } });
    },
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["campaign", id] }); toast.success(`Scheduled for ${r.recipients} recipients`); },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancel = useMutation({
    mutationFn: () => cancelFn({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaign", id] }); toast.success("Canceled"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const refreshCount = async () => {
    if (!channel) return;
    const out = await previewFn({ data: { audience, channel } });
    setAudienceCount(out.count);
  };
  useEffect(() => { setAudienceCount(null); }, [audience]);

  if (isLoading || !data) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="flex flex-col h-screen">
      <div className="px-4 py-2 border-b flex items-center gap-2 bg-card">
        <Link to="/campaigns"><Button size="sm" variant="ghost"><ArrowLeft className="w-4 h-4 mr-1"/>Back</Button></Link>
        <Input className="max-w-md" value={name} onChange={(e) => setName(e.target.value)} disabled={locked}/>
        <Badge variant="outline" className="uppercase">{channel}</Badge>
        <Badge>{status}</Badge>
        <div className="ml-auto flex gap-2 items-center">
          {status === "scheduled" || status === "sending" ? (
            <Button size="sm" variant="outline" onClick={() => cancel.mutate()}><X className="w-4 h-4 mr-1"/>Cancel</Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => save.mutate()} disabled={locked || save.isPending}>
            <Save className="w-4 h-4 mr-1"/>Save draft
          </Button>
          <Button size="sm" onClick={() => sendNow.mutate()} disabled={locked || sendNow.isPending}>
            <Send className="w-4 h-4 mr-1"/>Send now
          </Button>
        </div>
      </div>

      <Tabs defaultValue="compose" className="flex-1 overflow-hidden flex flex-col">
        <TabsList className="mx-4 mt-3 self-start">
          <TabsTrigger value="compose">Compose</TabsTrigger>
          <TabsTrigger value="audience">Audience</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
        </TabsList>

        <TabsContent value="compose" className="flex-1 overflow-auto p-4">
          {channel === "sms" ? (
            <div className="max-w-2xl space-y-2">
              <Label>SMS message</Label>
              <Textarea rows={8} value={content.message ?? ""} onChange={(e) => setContent({ ...content, message: e.target.value })} disabled={locked}/>
              <p className="text-xs text-muted-foreground">{(content.message ?? "").length} chars. Merge tags: {"{{first_name}}"}, {"{{full_name}}"}, {"{{title}}"}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="max-w-md">
                <Label>From name</Label>
                <Input
                  value={fromName}
                  placeholder={(settings as any)?.from_name || (settings as any)?.church_name || "New Estate Baptist Church, Akure"}
                  onChange={(e) => setFromName(e.target.value)}
                  disabled={locked}
                />
                <p className="text-xs text-muted-foreground mt-1">Shown to recipients as the sender. Leave blank to use the default from Settings.</p>
              </div>
              <EmailBlockEditor value={content} onChange={setContent}/>
            </div>
          )}
        </TabsContent>

        <TabsContent value="audience" className="flex-1 overflow-auto p-4 space-y-4">
          <div className="max-w-3xl space-y-4">
            <div className="space-y-2">
              <Label>Audience type</Label>
              <Select value={audience.mode} onValueChange={(v) => setAudience({ ...audience, mode: v as any })} disabled={locked}>
                <SelectTrigger className="max-w-xs"><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  <SelectItem value="tags">By tag</SelectItem>
                  <SelectItem value="manual">Pick individuals</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {audience.mode === "tags" && (
              <div className="space-y-2">
                <Label>Include tags</Label>
                <div className="flex flex-wrap gap-2">
                  {allTags.length === 0 && <p className="text-xs text-muted-foreground">No tags exist yet.</p>}
                  {allTags.map((t) => {
                    const on = audience.tags.includes(t);
                    return (
                      <Badge key={t} variant={on ? "default" : "outline"} className="cursor-pointer"
                        onClick={() => setAudience({ ...audience, tags: on ? audience.tags.filter((x) => x !== t) : [...audience.tags, t] })}>
                        {t}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}

            {audience.mode === "manual" && (
              <div className="space-y-2">
                <Label>Include members</Label>
                <MemberPicker members={members ?? []} selected={audience.include_ids}
                  onChange={(ids) => setAudience({ ...audience, include_ids: ids })} channel={channel!}/>
              </div>
            )}

            <div className="space-y-2">
              <Label>Exclude members</Label>
              <p className="text-xs text-muted-foreground">Always exclude these people, regardless of the audience above.</p>
              <MemberPicker members={members ?? []} selected={audience.exclude_ids}
                onChange={(ids) => setAudience({ ...audience, exclude_ids: ids })} channel={channel!}/>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button variant="outline" onClick={refreshCount}>Preview recipient count</Button>
              {audienceCount !== null && <span className="text-sm text-muted-foreground">{audienceCount} recipient(s)</span>}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="flex-1 overflow-auto p-4">
          <div className="max-w-md space-y-3">
            <Label>Send at</Label>
            <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} disabled={locked}/>
            <Button onClick={() => schedule.mutate()} disabled={locked || schedule.isPending || !scheduledAt}>
              <Calendar className="w-4 h-4 mr-1"/>Schedule send
            </Button>
            <p className="text-xs text-muted-foreground">Cron processes scheduled campaigns approximately every minute.</p>
          </div>
        </TabsContent>

        <TabsContent value="results" className="flex-1 overflow-auto p-4">
          <Card className="divide-y max-w-4xl">
            {data.recipients.length === 0 && <div className="p-6 text-muted-foreground">No recipients yet — send the campaign to generate this list.</div>}
            {data.recipients.map((r: any) => (
              <div key={r.id} className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{r.members?.full_name}</p>
                  <p className="text-xs text-muted-foreground">{channel === "sms" ? r.members?.phone : r.members?.email}</p>
                  {r.error && <p className="text-xs text-destructive">{r.error}</p>}
                </div>
                <Badge variant={r.status === "sent" ? "default" : r.status === "failed" ? "destructive" : "secondary"}>{r.status}</Badge>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MemberPicker({ members, selected, onChange, channel }: {
  members: any[]; selected: string[]; onChange: (ids: string[]) => void; channel: "sms" | "email";
}) {
  const [q, setQ] = useState("");
  const sel = new Set(selected);
  const visible = members.filter((m) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return m.full_name.toLowerCase().includes(s) || (m.phone ?? "").includes(s) || (m.email ?? "").toLowerCase().includes(s);
  });
  return (
    <Card className="max-w-xl">
      <div className="p-2 border-b">
        <Input placeholder="Search members…" value={q} onChange={(e) => setQ(e.target.value)}/>
      </div>
      <div className="max-h-72 overflow-auto divide-y">
        {visible.slice(0, 200).map((m) => {
          const reachable = channel === "sms" ? !!m.phone : !!m.email;
          return (
            <label key={m.id} className={`flex items-center gap-2 p-2 text-sm ${!reachable ? "opacity-50" : ""}`}>
              <Checkbox checked={sel.has(m.id)} onCheckedChange={(v) => {
                const next = new Set(sel);
                if (v) next.add(m.id); else next.delete(m.id);
                onChange(Array.from(next));
              }}/>
              <span className="flex-1">{m.full_name}</span>
              <span className="text-xs text-muted-foreground">{channel === "sms" ? (m.phone ?? "no phone") : (m.email ?? "no email")}</span>
            </label>
          );
        })}
      </div>
      <div className="p-2 border-t text-xs text-muted-foreground">{selected.length} selected</div>
    </Card>
  );
}