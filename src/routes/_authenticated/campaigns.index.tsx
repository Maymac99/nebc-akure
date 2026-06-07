import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCampaigns, deleteCampaign, upsertCampaign } from "@/lib/campaigns.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, MessageSquare, Mail, Send } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/campaigns/")({
  head: () => ({ meta: [{ title: "Campaigns — Nebc Akure CRM" }] }),
  component: CampaignsPage,
});

const STATUS_VARIANT: Record<string, any> = {
  draft: "secondary", scheduled: "outline", sending: "default", completed: "default", failed: "destructive", canceled: "secondary",
};

function CampaignsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listCampaigns);
  const delFn = useServerFn(deleteCampaign);
  const saveFn = useServerFn(upsertCampaign);
  const { data, isLoading } = useQuery({ queryKey: ["campaigns"], queryFn: () => listFn() });

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campaigns"] }); toast.success("Deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const create = async (channel: "sms" | "email") => {
    const out = await saveFn({ data: {
      name: channel === "sms" ? "Untitled SMS campaign" : "Untitled email campaign",
      channel,
      content: channel === "sms"
        ? { message: "Hello {{first_name}}, " }
        : { subject: "Hello {{first_name}}", preheader: "", blocks: [
            { id: "b1", type: "heading", text: "Hello {{first_name}}!", level: 1, align: "center" },
            { id: "b2", type: "text", text: "Write your message here." },
          ] },
      audience: { mode: "all", tags: [], include_ids: [], exclude_ids: [] },
    }});
    navigate({ to: "/campaigns/$id", params: { id: out.id } });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Campaigns</h1>
          <p className="text-muted-foreground">Send SMS or email to one member, a tagged group, or your whole list.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => create("sms")}><MessageSquare className="w-4 h-4 mr-2"/>New SMS</Button>
          <Button onClick={() => create("email")}><Mail className="w-4 h-4 mr-2"/>New Email</Button>
        </div>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {!isLoading && data?.length === 0 && (
        <Card className="p-12 text-center text-muted-foreground">
          <Send className="w-10 h-10 mx-auto mb-3 opacity-50"/>
          <p>No campaigns yet.</p>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data?.map((c: any) => (
          <Card key={c.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between">
              <Link to="/campaigns/$id" params={{ id: c.id }} className="flex-1">
                <div className="flex items-center gap-2">
                  {c.channel === "sms" ? <MessageSquare className="w-4 h-4 text-chart-2"/> : <Mail className="w-4 h-4 text-chart-1"/>}
                  <h3 className="font-semibold hover:underline">{c.name}</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wide">{c.channel}</p>
              </Link>
              <Badge variant={STATUS_VARIANT[c.status] ?? "secondary"}>{c.status}</Badge>
            </div>
            <div className="text-xs text-muted-foreground">
              {c.total_recipients > 0 ? `${c.sent_count}/${c.total_recipients} sent · ${c.failed_count} failed` : "No recipients yet"}
            </div>
            <div className="flex justify-end">
              <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete "${c.name}"?`)) del.mutate(c.id); }}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}