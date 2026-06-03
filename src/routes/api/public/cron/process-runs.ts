import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/cron/process-runs")({
  server: {
    handlers: {
      POST: async () => {
        const { processRuns } = await import("@/lib/automation-engine.server");
        try {
          const out = await processRuns();
          return Response.json({ ok: true, ...out });
        } catch (e) {
          return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
        }
      },
    },
  },
});