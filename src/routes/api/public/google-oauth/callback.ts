import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/google-oauth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const error = url.searchParams.get("error");
        if (error) return redirectTo(url.origin, `error=${encodeURIComponent(error)}`);
        if (!code || !state) return redirectTo(url.origin, "error=missing_code");

        const { verifyState, exchangeCode, storeTokens } = await import("@/lib/google-oauth.server");
        const userId = verifyState(state);
        if (!userId) return redirectTo(url.origin, "error=invalid_state");
        try {
          const tok = await exchangeCode(code, url.origin);
          if (!tok.refresh_token) {
            // First-time consent normally returns a refresh token; warn otherwise.
            return redirectTo(url.origin, "error=no_refresh_token");
          }
          await storeTokens(userId, tok);
          return redirectTo(url.origin, "google=connected");
        } catch (e) {
          return redirectTo(url.origin, `error=${encodeURIComponent(e instanceof Error ? e.message : String(e))}`);
        }
      },
    },
  },
});

function redirectTo(origin: string, qs: string): Response {
  return new Response(null, { status: 302, headers: { Location: `${origin}/settings?${qs}` } });
}