import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listWhatsAppGroups = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: s, error } = await context.supabase
      .from("app_settings").select("*").eq("id", 1).single();
    if (error || !s) throw new Error("Settings not found");
    const { listOpenWAGroups } = await import("./channels.server");
    return await listOpenWAGroups(s);
  });

const testInput = z.object({
  target: z.object({
    kind: z.enum(["phone", "group"]),
    value: z.string().trim().min(1).max(200),
  }),
  message: z.string().trim().min(1).max(4000).optional(),
});

export const sendWhatsAppTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => testInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: s, error } = await context.supabase
      .from("app_settings").select("*").eq("id", 1).single();
    if (error || !s) throw new Error("Settings not found");
    const { sendWhatsApp } = await import("./channels.server");
    const msg = data.message || `Test message from ${s.church_name}.`;
    const result = await sendWhatsApp(s, data.target, msg);
    if (!result.success) throw new Error(result.error || "WhatsApp send failed");
    return { ok: true, messageId: result.messageId };
  });