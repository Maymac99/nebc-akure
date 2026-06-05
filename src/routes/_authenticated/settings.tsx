import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { getSettings, updateSettings, testIntegration } from "@/lib/settings.functions";
import { getGoogleStatus, startGoogleConnect, disconnectGoogle } from "@/lib/google-oauth.functions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MessageSquare, Send, Church, Mail } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Church CRM" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const getFn = useServerFn(getSettings);
  const saveFn = useServerFn(updateSettings);
  const testFn = useServerFn(testIntegration);
  const gStatusFn = useServerFn(getGoogleStatus);
  const gStartFn = useServerFn(startGoogleConnect);
  const gDisconnectFn = useServerFn(disconnectGoogle);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => getFn() });
  const { data: gStatus } = useQuery({ queryKey: ["google-status"], queryFn: () => gStatusFn() });
  const [form, setForm] = useState<any>(null);
  const [testPhone, setTestPhone] = useState("");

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
      from_name: form.from_name || null,
      termii_api_key: form.termii_api_key || null,
      termii_sender_id: form.termii_sender_id || null,
      telegram_bot_token: form.telegram_bot_token || null,
      telegram_chat_id: form.telegram_chat_id || null,
    }}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["settings"] }); toast.success("Settings saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const test = useMutation({
    mutationFn: (channel: "sms" | "telegram") => testFn({ data: { channel, to: channel === "sms" ? testPhone : "x" } }),
    onSuccess: () => toast.success("Test sent"),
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
          <TabsTrigger value="gmail"><Mail className="w-4 h-4 mr-2"/>Gmail</TabsTrigger>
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
      </Tabs>

      <div className="flex justify-end">
        <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button>
      </div>
    </div>
  );
}