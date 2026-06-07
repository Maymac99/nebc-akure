import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { getSettings, updateSettings, testIntegration } from "@/lib/settings.functions";
import { getGoogleStatus, startGoogleConnect, disconnectGoogle } from "@/lib/google-oauth.functions";
import { listWhatsAppGroups, sendWhatsAppTest } from "@/lib/whatsapp.functions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Send, Church, Mail, Share2, Plus, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Nebc Akure CRM" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const getFn = useServerFn(getSettings);
  const saveFn = useServerFn(updateSettings);
  const testFn = useServerFn(testIntegration);
  const gStatusFn = useServerFn(getGoogleStatus);
  const gStartFn = useServerFn(startGoogleConnect);
  const gDisconnectFn = useServerFn(disconnectGoogle);
  const listGroupsFn = useServerFn(listWhatsAppGroups);
  const waTestFn = useServerFn(sendWhatsAppTest);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => getFn() });
  const { data: gStatus } = useQuery({ queryKey: ["google-status"], queryFn: () => gStatusFn() });
  const [form, setForm] = useState<any>(null);
  const [testPhone, setTestPhone] = useState("");
  const [waTarget, setWaTarget] = useState<"phone" | "group">("phone");
  const [waGroupId, setWaGroupId] = useState("");
  const [waMessage, setWaMessage] = useState("");
  const groupsQ = useQuery({
    queryKey: ["wa-groups"],
    queryFn: () => listGroupsFn(),
    enabled: waTarget === "group",
    retry: false,
  });

  useEffect(() => { if (data) setForm(data); }, [data]);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("google") === "connected") { toast.success("Google account connected"); window.history.replaceState({}, "", "/settings"); qc.invalidateQueries({ queryKey: ["google-status"] }); }
    else if (p.get("error")) { toast.error(`Google: ${p.get("error")}`); window.history.replaceState({}, "", "/settings"); }
  }, [qc]);

  const connectGoogle = async () => {
    try { const { url } = await gStartFn({}); window.location.href = url; }
    catch (e) { toast.error(e instanceof Error ? e.message : String(e)); }
  };
  const disconnectGoogleMut = useMutation({
    mutationFn: () => gDisconnectFn({}),
    onSuccess: () => { toast.success("Google disconnected"); qc.invalidateQueries({ queryKey: ["google-status"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: () => saveFn({ data: {
      church_name: form.church_name,
      church_address: form.church_address ?? "",
      from_name: form.from_name ?? "",
      whatsapp_api_key: form.whatsapp_api_key || null,
      whatsapp_gateway_url: form.whatsapp_gateway_url || null,
      whatsapp_session_id: form.whatsapp_session_id || null,
      termii_api_key: form.termii_api_key || null,
      termii_sender_id: form.termii_sender_id || null,
      telegram_bot_token: form.telegram_bot_token || null,
      telegram_chat_id: form.telegram_chat_id || null,
      social_links: Array.isArray(form.social_links)
        ? form.social_links.filter((l: any) => l && l.name && l.url && l.icon_url)
        : [],
    }}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["settings"] }); toast.success("Settings saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const test = useMutation({
    mutationFn: (channel: "sms" | "telegram" | "whatsapp") =>
  testFn({
    data: {
      channel,
      to:
        channel === "sms" || channel === "whatsapp"
          ? testPhone
          : "x",
    },
  }),
    onSuccess: () => toast.success("Test sent"),
    onError: (e: Error) => toast.error(e.message),
  });

  const waTest = useMutation({
    mutationFn: () => waTestFn({
      data: {
        target: { kind: waTarget, value: waTarget === "group" ? waGroupId : testPhone },
        message: waMessage || undefined,
      },
    }),
    onSuccess: () => toast.success("WhatsApp test sent"),
    onError: (e: Error) => toast.error(e.message),
  });

  if (!form) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure your church profile and notification integrations.</p>
      </div>

      <Tabs defaultValue="church">
        <TabsList>
          <TabsTrigger value="church"><Church className="w-4 h-4 mr-2"/>Church</TabsTrigger>
          <TabsTrigger value="sms"><MessageSquare className="w-4 h-4 mr-2"/>SMS (Termii)</TabsTrigger>
          <TabsTrigger value="telegram"><Send className="w-4 h-4 mr-2"/>Telegram</TabsTrigger>
          <TabsTrigger value="whatsapp"><Send className="w-4 h-4 mr-2"/>WhatsApp</TabsTrigger>
          <TabsTrigger value="gmail"><Mail className="w-4 h-4 mr-2"/>Gmail</TabsTrigger>
          <TabsTrigger value="social"><Share2 className="w-4 h-4 mr-2"/>Social</TabsTrigger>
        </TabsList>

        <TabsContent value="church">
          <Card className="p-6 space-y-4">
            <div className="space-y-2"><Label>Church name</Label>
              <Input value={form.church_name} onChange={(e) => setForm({ ...form, church_name: e.target.value })}/></div>
            <div className="space-y-2"><Label>Address</Label>
              <Textarea rows={2} value={form.church_address ?? ""} onChange={(e) => setForm({ ...form, church_address: e.target.value })}/></div>
            <div className="space-y-2"><Label>Email "From" name</Label>
              <Input value={form.from_name ?? ""} placeholder="New Estate Baptist Church, Akure"
                onChange={(e) => setForm({ ...form, from_name: e.target.value })}/>
              <p className="text-xs text-muted-foreground">Recipients will see this name on outgoing campaign emails. Each campaign can override it.</p>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="sms">
          <Card className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">SMS messages are sent via <a href="https://termii.com" target="_blank" rel="noreferrer" className="underline">Termii</a>. Add your API key and approved Sender ID.</p>
            <div className="space-y-2"><Label>Termii API key</Label>
              <Input type="password" value={form.termii_api_key ?? ""} onChange={(e) => setForm({ ...form, termii_api_key: e.target.value })}/></div>
            <div className="space-y-2"><Label>Sender ID</Label>
              <Input value={form.termii_sender_id ?? ""} placeholder="e.g. NEBC Akure" onChange={(e) => setForm({ ...form, termii_sender_id: e.target.value })}/></div>
            <div className="border-t pt-4 space-y-2">
              <Label>Send a test SMS</Label>
              <div className="flex gap-2">
                <Input placeholder="Phone (e.g. 08137729634)" value={testPhone} onChange={(e) => setTestPhone(e.target.value)}/>
                <Button variant="outline" disabled={!testPhone || test.isPending} onClick={() => test.mutate("sms")}>Send test</Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="whatsapp">
          <Card className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              WhatsApp messages are sent via your self-hosted <b>OpenWA</b> gateway.
              Create a session in the OpenWA dashboard, scan the QR with the church WhatsApp number,
              then paste the gateway URL, API key, and session ID below.
            </p>
            <div className="space-y-2"><Label>Gateway URL</Label>
              <Input value={form.whatsapp_gateway_url ?? ""} placeholder="https://openwa-production-cef0.up.railway.app" onChange={(e) => setForm({ ...form, whatsapp_gateway_url: e.target.value })}/>
              <p className="text-xs text-muted-foreground">Base URL only, no trailing slash and no <code>/api</code> suffix.</p>
            </div>
            <div className="space-y-2"><Label>OpenWA API key</Label>
              <Input type="password" value={form.whatsapp_api_key ?? ""} onChange={(e) => setForm({ ...form, whatsapp_api_key: e.target.value })}/></div>
            <div className="space-y-2"><Label>Session ID</Label>
              <Input value={form.whatsapp_session_id ?? ""} placeholder="e.g. church-main" onChange={(e) => setForm({ ...form, whatsapp_session_id: e.target.value })}/>
              <p className="text-xs text-muted-foreground">Name of the session you created in the OpenWA dashboard.</p>
            </div>
            <div className="border-t pt-4 space-y-3">
              <Label>Send a test WhatsApp message</Label>
              <div className="grid grid-cols-2 gap-2">
                <Select value={waTarget} onValueChange={(v) => setWaTarget(v as any)}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="phone">Direct number</SelectItem>
                    <SelectItem value="group">Group</SelectItem>
                  </SelectContent>
                </Select>
                {waTarget === "phone" ? (
                  <Input placeholder="Phone (e.g. 08137729634)" value={testPhone} onChange={(e) => setTestPhone(e.target.value)}/>
                ) : (
                  <Select value={waGroupId} onValueChange={setWaGroupId}>
                    <SelectTrigger>
                      <SelectValue placeholder={groupsQ.isLoading ? "Loading groups…" : groupsQ.error ? "Failed to load" : "Pick a group"}/>
                    </SelectTrigger>
                    <SelectContent>
                      {(groupsQ.data ?? []).map((g) => (
                        <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              {waTarget === "group" && groupsQ.error && (
                <p className="text-xs text-destructive">{(groupsQ.error as Error).message}</p>
              )}
              <Textarea rows={3} placeholder="Optional message (defaults to a test line)" value={waMessage} onChange={(e) => setWaMessage(e.target.value)}/>
              <Button variant="outline" disabled={waTest.isPending || (waTarget === "phone" ? !testPhone : !waGroupId)} onClick={() => waTest.mutate()}>
                {waTest.isPending ? "Sending…" : "Send test"}
              </Button>
            </div>
          </Card>
        </TabsContent>        

        <TabsContent value="telegram">
          <Card className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">Internal notifications are posted to a Telegram group via your bot. Create a bot with @BotFather, add it to your group, and paste the token + chat ID.</p>
            <div className="space-y-2"><Label>Bot token</Label>
              <Input type="password" value={form.telegram_bot_token ?? ""} onChange={(e) => setForm({ ...form, telegram_bot_token: e.target.value })}/></div>
            <div className="space-y-2"><Label>Chat ID</Label>
              <Input value={form.telegram_chat_id ?? ""} placeholder="-100…" onChange={(e) => setForm({ ...form, telegram_chat_id: e.target.value })}/></div>
            <div className="border-t pt-4">
              <Button variant="outline" disabled={test.isPending} onClick={() => test.mutate("telegram")}>Send test notification</Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="gmail">
          <Card className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              Connect your Google account so the app sends campaign emails from your Gmail address. Each admin connects their own account.
            </p>
            {gStatus?.connected ? (
              <div className="flex items-center justify-between border rounded-md p-3 bg-muted/30">
                <div>
                  <p className="text-sm font-medium">Connected</p>
                  <p className="text-xs text-muted-foreground">{gStatus.email ?? "Google account"}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={connectGoogle}>Reconnect</Button>
                  <Button variant="destructive" onClick={() => disconnectGoogleMut.mutate()}>Disconnect</Button>
                </div>
              </div>
            ) : (
              <Button onClick={connectGoogle}><Mail className="w-4 h-4 mr-2"/>Connect Google</Button>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="social">
          <Card className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              These social profiles are used by the email <b>Social Follow</b> block. Add as many as you like — name, link, and an icon image URL.
            </p>
            <SocialLinksForm
              value={Array.isArray(form.social_links) ? form.social_links : []}
              onChange={(v) => setForm({ ...form, social_links: v })}
            />
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button>
      </div>
    </div>
  );
}

type SocialLinkRow = { name: string; url: string; icon_url: string };

function SocialLinksForm({ value, onChange }: { value: SocialLinkRow[]; onChange: (v: SocialLinkRow[]) => void }) {
  const update = (i: number, patch: Partial<SocialLinkRow>) => onChange(value.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));
  const add = () => onChange([...value, { name: "", url: "", icon_url: "" }]);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir; if (j < 0 || j >= value.length) return;
    const next = [...value]; [next[i], next[j]] = [next[j], next[i]]; onChange(next);
  };
  const presets: Record<string, string> = {
    Facebook: "https://cdn-icons-png.flaticon.com/512/733/733547.png",
    Instagram: "https://cdn-icons-png.flaticon.com/512/2111/2111463.png",
    "X (Twitter)": "https://cdn-icons-png.flaticon.com/512/5968/5968830.png",
    YouTube: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png",
    Telegram: "https://cdn-icons-png.flaticon.com/512/2111/2111646.png",
    WhatsApp: "https://cdn-icons-png.flaticon.com/512/733/733585.png",
    LinkedIn: "https://cdn-icons-png.flaticon.com/512/174/174857.png",
    TikTok: "https://cdn-icons-png.flaticon.com/512/3046/3046121.png",
  };
  return (
    <div className="space-y-3">
      {value.length === 0 && <p className="text-xs text-muted-foreground">No social profiles yet. Click "Add link" to start.</p>}
      {value.map((l, i) => (
        <div key={i} className="border rounded-md p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">#{i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0}><ChevronUp className="w-4 h-4"/></Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === value.length - 1}><ChevronDown className="w-4 h-4"/></Button>
              <Button type="button" size="icon" variant="ghost" onClick={() => remove(i)}><Trash2 className="w-4 h-4 text-destructive"/></Button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="space-y-1"><Label>Name</Label><Input value={l.name} placeholder="Facebook" onChange={(e) => update(i, { name: e.target.value })}/></div>
            <div className="space-y-1"><Label>Link URL</Label><Input value={l.url} placeholder="https://facebook.com/yourpage" onChange={(e) => update(i, { url: e.target.value })}/></div>
            <div className="space-y-1"><Label>Icon image URL</Label><Input value={l.icon_url} placeholder="https://…/icon.png" onChange={(e) => update(i, { icon_url: e.target.value })}/></div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-muted-foreground">Quick icons:</span>
            {Object.entries(presets).map(([name, url]) => (
              <button key={name} type="button" className="border rounded px-1.5 py-0.5 text-[10px] hover:bg-accent flex items-center gap-1"
                onClick={() => update(i, { icon_url: url, name: l.name || name })}>
                <img src={url} alt={name} className="w-3 h-3"/>{name}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={add}><Plus className="w-4 h-4 mr-1"/>Add link</Button>
    </div>
  );
}
