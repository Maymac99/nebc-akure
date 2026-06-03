import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/cron/scan-automations")({
  server: {
    handlers: {
      POST: async () => {
        const { scanAndEnqueue } = await import("@/lib/automation-engine.server");
        try {
          const out = await scanAndEnqueue();
          return Response.json({ ok: true, ...out });
        } catch (e) {
          return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
        }
      },
    },
  },
});