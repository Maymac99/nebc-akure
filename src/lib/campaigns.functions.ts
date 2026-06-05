import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const audienceSchema = z.object({
  mode: z.enum(["all", "tags", "manual"]),
  tags: z.array(z.string()).default([]),
  include_ids: z.array(z.string().uuid()).default([]),
  exclude_ids: z.array(z.string().uuid()).default([]),
});

const contentSchema = z.object({
  message: z.string().optional(),          // SMS
  subject: z.string().optional(),          // Email
  preheader: z.string().optional(),
  blocks: z.array(z.any()).optional(),
  bgColor: z.string().optional(),
  contentBgColor: z.string().optional(),
  rows: z.array(z.any()).optional(),
  rawHtml: z.string().optional(),
}).passthrough();

const campaignInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  channel: z.enum(["sms", "email"]),
  content: contentSchema,
  audience: audienceSchema,
  scheduled_at: z.string().datetime().optional().nullable(),
  from_name: z.string().trim().max(200).optional().nullable(),
});

export const listCampaigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("campaigns").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getCampaign = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("campaigns").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    const { data: recipients } = await context.supabase
      .from("campaign_recipients")
      .select("*, members(full_name, phone, email)")
      .eq("campaign_id", data.id);
    return { campaign: row, recipients: recipients ?? [] };
  });

export const upsertCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => campaignInput.parse(d))
  .handler(async ({ data, context }) => {
    const payload: any = {
      name: data.name,
      channel: data.channel,
      content: data.content,
      audience: data.audience,
      scheduled_at: data.scheduled_at || null,
      from_name: data.from_name ?? null,
      created_by: context.userId,
    };
    if (data.id) {
      const { error } = await context.supabase.from("campaigns").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: row, error } = await context.supabase.from("campaigns").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const deleteCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("campaigns").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Resolve audience -> member ids
async function resolveAudience(supabase: any, audience: z.infer<typeof audienceSchema>, channel: "sms" | "email") {
  const need = channel === "sms" ? "phone" : "email";
  let q = supabase.from("members").select(`id, full_name, ${need}, tags`);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const exclude = new Set(audience.exclude_ids);
  let ids = (data ?? []).filter((m: any) => m[need]).map((m: any) => ({ id: m.id, tags: m.tags ?? [] }));
  if (audience.mode === "tags" && audience.tags.length) {
    ids = ids.filter((m: any) => m.tags.some((t: string) => audience.tags.includes(t)));
  } else if (audience.mode === "manual") {
    const inc = new Set(audience.include_ids);
    ids = ids.filter((m: any) => inc.has(m.id));
  }
  return ids.filter((m: any) => !exclude.has(m.id)).map((m: any) => m.id);
}

export const previewAudience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ audience: audienceSchema, channel: z.enum(["sms","email"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const ids = await resolveAudience(context.supabase, data.audience, data.channel);
    return { count: ids.length };
  });

// Materialize recipients and either mark scheduled or sending.
export const launchCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid(),
    mode: z.enum(["now", "schedule"]),
    scheduled_at: z.string().datetime().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: c, error } = await context.supabase.from("campaigns").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    if (c.status !== "draft" && c.status !== "scheduled") {
      throw new Error("Only draft or scheduled campaigns can be launched");
    }
    const ids = await resolveAudience(context.supabase, c.audience as any, c.channel);
    if (!ids.length) throw new Error("No matching recipients have a valid " + (c.channel === "sms" ? "phone" : "email"));

    // wipe and re-insert recipients
    await context.supabase.from("campaign_recipients").delete().eq("campaign_id", c.id);
    const rows = ids.map((member_id: string) => ({ campaign_id: c.id, member_id, status: "pending" as const }));
    const { error: ie } = await context.supabase.from("campaign_recipients").insert(rows);
    if (ie) throw new Error(ie.message);

    const update: any = {
      total_recipients: ids.length,
      sent_count: 0,
      failed_count: 0,
      last_error: null,
      completed_at: null,
    };
    if (data.mode === "schedule") {
      if (!data.scheduled_at) throw new Error("scheduled_at required");
      update.status = "scheduled";
      update.scheduled_at = data.scheduled_at;
      update.started_at = null;
    } else {
      update.status = "sending";
      update.scheduled_at = null;
      update.started_at = new Date().toISOString();
    }
    const { error: ue } = await context.supabase.from("campaigns").update(update).eq("id", c.id);
    if (ue) throw new Error(ue.message);

    if (data.mode === "now") {
      // Process the first batch immediately so single-recipient / small sends complete without waiting for cron.
      const { processCampaigns } = await import("./campaign-engine.server");
      try { await processCampaigns(); } catch (e) { console.error("immediate processCampaigns failed", e); }
    }
    return { ok: true, recipients: ids.length };
  });

export const cancelCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("campaigns")
      .update({ status: "canceled", completed_at: new Date().toISOString() })
      .eq("id", data.id).in("status", ["scheduled", "sending"]);
    if (error) throw new Error(error.message);
    return { ok: true };
  });