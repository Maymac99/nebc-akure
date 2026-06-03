import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/cron/process-campaigns")({
  server: {
    handlers: {
      POST: async () => {
        const { processCampaigns } = await import("@/lib/campaign-engine.server");
        try {
          const out = await processCampaigns();
          return Response.json({ ok: true, ...out });
        } catch (e) {
          return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
        }
      },
    },
  },
});