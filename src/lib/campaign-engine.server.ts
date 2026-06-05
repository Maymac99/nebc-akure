import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendSms, applyMergeTags } from "./channels.server";
import { applyMergeTagsToContent, renderEmail, type EmailContent } from "./email-blocks";
import { sendGmailAs } from "./google-oauth.server";

const BATCH = 25;

export async function processCampaigns(): Promise<{ campaigns: number; sent: number; failed: number }> {
  // Promote scheduled -> sending when due
  const now = new Date().toISOString();
  await supabaseAdmin.from("campaigns")
    .update({ status: "sending", started_at: now })
    .eq("status", "scheduled")
    .lte("scheduled_at", now);

  const { data: campaigns, error } = await supabaseAdmin
    .from("campaigns").select("*").eq("status", "sending").limit(10);
  if (error) throw new Error(error.message);

  const { data: settings, error: se } = await supabaseAdmin.from("app_settings").select("*").eq("id", 1).single();
  if (se) throw new Error(se.message);

  let sent = 0, failed = 0;
  for (const c of campaigns ?? []) {
    const r = await processOneCampaign(c, settings);
    sent += r.sent; failed += r.failed;
  }
  return { campaigns: campaigns?.length ?? 0, sent, failed };
}

async function processOneCampaign(c: any, settings: any) {
  const { data: recipients, error } = await supabaseAdmin
    .from("campaign_recipients")
    .select("*, members(*)")
    .eq("campaign_id", c.id)
    .eq("status", "pending")
    .limit(BATCH);
  if (error) throw new Error(error.message);

  let sent = 0, failed = 0;
  for (const r of recipients ?? []) {
    const member = r.members;
    try {
      if (c.channel === "sms") {
        if (!member.phone) throw new Error("No phone");
        const msg = applyMergeTags(c.content?.message ?? "", member);
        await sendSms(settings, member.phone, msg);
      } else {
        if (!member.email) throw new Error("No email");
        if (!c.created_by) throw new Error("Campaign has no creator — cannot send email.");
        const merged = applyMergeTagsToContent(c.content as EmailContent, member);
        const { html } = renderEmail(merged);
        if (!html) throw new Error("Empty email");
        const subject = (merged.subject ?? c.name) || "(no subject)";
        const fromName = c.from_name || settings?.from_name || settings?.church_name || null;
        await sendGmailAs(c.created_by, member.email, subject, html, fromName);
      }
      await supabaseAdmin.from("campaign_recipients").update({
        status: "sent", sent_at: new Date().toISOString(), error: null,
      }).eq("id", r.id);
      sent++;
    } catch (e) {
      await supabaseAdmin.from("campaign_recipients").update({
        status: "failed", error: e instanceof Error ? e.message : String(e),
      }).eq("id", r.id);
      failed++;
    }
  }

  // Recount + maybe complete
  const { data: counts } = await supabaseAdmin
    .from("campaign_recipients")
    .select("status", { count: "exact" })
    .eq("campaign_id", c.id);
  const sentTotal = (counts ?? []).filter((x: any) => x.status === "sent").length;
  const failedTotal = (counts ?? []).filter((x: any) => x.status === "failed").length;
  const pendingTotal = (counts ?? []).filter((x: any) => x.status === "pending").length;

  const patch: any = { sent_count: sentTotal, failed_count: failedTotal };
  if (pendingTotal === 0) {
    patch.status = failedTotal > 0 && sentTotal === 0 ? "failed" : "completed";
    patch.completed_at = new Date().toISOString();
  }
  await supabaseAdmin.from("campaigns").update(patch).eq("id", c.id);

  return { sent, failed };
}