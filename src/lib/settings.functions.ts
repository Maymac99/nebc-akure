import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("app_settings").select("*").eq("id", 1).single();
    if (error) throw new Error(error.message);
    return data;
  });

const settingsInput = z.object({
  church_name: z.string().trim().min(1).max(200),
  church_address: z.string().trim().max(500).default(""),
  from_name: z.string().trim().max(200).optional(),
  whatsapp_api_key: z.string().trim().max(500).optional().nullable(),
  whatsapp_gateway_url: z.string().trim().max(500).optional().nullable(),
  whatsapp_session_id: z.string().trim().max(200).optional().nullable(),
  termii_api_key: z.string().trim().max(500).optional().nullable(),
  termii_sender_id: z.string().trim().max(40).optional().nullable(),
  telegram_bot_token: z.string().trim().max(200).optional().nullable(),
  telegram_chat_id: z.string().trim().max(80).optional().nullable(),
  social_links: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    url: z.string().trim().url().max(500),
    icon_url: z.string().trim().url().max(500),
  })).max(30).optional(),
});

export const updateSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => settingsInput.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("app_settings").update(data).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const testIntegration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    channel: z.enum(["sms", "telegram", "whatsapp"]),
    to: z.string().trim().min(1).max(200),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: s, error } = await context.supabase.from("app_settings").select("*").eq("id", 1).single();
    if (error || !s) throw new Error("Settings not found");
    const { sendSms, sendTelegram, sendWhatsApp } = await import("./channels.server");
    if (data.channel === "sms") {
      await sendSms(s, data.to, `Test message from ${s.church_name}.`);
    } else if(data.channel === "whatsapp"){
      await sendWhatsApp(s, data.to, `Test message from ${s.church_name}.`);
    }else {
      await sendTelegram(s, `<b>Test notification</b>\nFrom ${s.church_name}.`);
    }
    return { ok: true };
  });
