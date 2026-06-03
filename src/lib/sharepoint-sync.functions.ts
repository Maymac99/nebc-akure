import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const syncMembersFromSharepoint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { syncFromSharepoint } = await import("./sharepoint-sync.server");
    return await syncFromSharepoint(context.userId);
  });