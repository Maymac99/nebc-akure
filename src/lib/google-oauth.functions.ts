import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function originFromRequest(): string {
  const fwdHost = getRequestHeader("x-forwarded-host");
  const fwdProto = getRequestHeader("x-forwarded-proto");
  if (fwdHost) return `${fwdProto ?? "https"}://${fwdHost}`;
  const req = getRequest();
  return new URL(req.url).origin;
}

export const startGoogleConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { buildAuthUrl } = await import("./google-oauth.server");
    return { url: buildAuthUrl(context.userId, originFromRequest()) };
  });

export const getGoogleStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getGoogleStatus } = await import("./google-oauth.server");
    return await getGoogleStatus(context.userId);
  });

export const disconnectGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnectGoogleFor } = await import("./google-oauth.server");
    await disconnectGoogleFor(context.userId);
    return { ok: true };
  });