import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const graphSchema = z.object({
  nodes: z.array(z.object({
    id: z.string(),
    type: z.string(),
    position: z.object({ x: z.number(), y: z.number() }),
    data: z.record(z.string(), z.any()),
  })),
  edges: z.array(z.object({
    id: z.string(),
    source: z.string(),
    target: z.string(),
  })),
});

const automationInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).optional().nullable(),
  enabled: z.boolean(),
  trigger_kind: z.enum(["birthday", "anniversary"]),
  trigger_condition: z.string().optional(),
  trigger_offset_days: z.number().int().min(-30).max(30),
  graph: graphSchema,
});

export const listAutomations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("automations").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getAutomation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("automations").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    return row;
  });

export const upsertAutomation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => automationInput.parse(d))
  .handler(async ({ data, context }) => {
    const { trigger_condition: _tc, ...rest } = data;
    const payload = { ...rest, created_by: context.userId };
    if (data.id) {
      const { error } = await context.supabase.from("automations").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: row, error } = await context.supabase.from("automations").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const deleteAutomation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("automations").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listRuns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("automation_runs")
      .select("*, members(full_name), automations(name), automation_run_steps(*)")
      .order("started_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listUpcomingRuns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const now = new Date();
    const horizon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const { data: runs, error } = await context.supabase
      .from("automation_runs")
      .select("*, members(full_name), automations(name)")
      .in("status", ["pending", "running"])
      .order("resume_at", { ascending: true, nullsFirst: true })
      .limit(200);
    if (error) throw new Error(error.message);

    const pending = (runs ?? []).filter((r) => r.status === "pending" || !r.resume_at);
    const scheduled = (runs ?? []).filter((r) => r.resume_at && new Date(r.resume_at) <= horizon);

    // Forecast: birthday/anniversary triggers in next 7 days for enabled automations.
    const [{ data: autos }, { data: members }] = await Promise.all([
      context.supabase.from("automations").select("id, name, trigger_kind, trigger_offset_days, enabled").eq("enabled", true),
      context.supabase.from("members").select("id, full_name, date_of_birth, wedding_anniversary"),
    ]);
    const forecast: Array<{
      automation_id: string; automation_name: string; member_id: string;
      member_name: string; will_start_at: string; trigger_kind: string;
    }> = [];
    for (const a of autos ?? []) {
      if (a.trigger_kind !== "birthday" && a.trigger_kind !== "anniversary") continue;
      for (const m of members ?? []) {
        const field = a.trigger_kind === "birthday" ? m.date_of_birth : m.wedding_anniversary;
        if (!field) continue;
        const [, fm, fd] = field.split("-").map(Number);
        // Find the next occurrence within 7 days, accounting for trigger_offset_days
        for (let day = 0; day <= 7; day++) {
          const target = new Date();
          target.setDate(now.getDate() + day + a.trigger_offset_days);
          if (target.getMonth() + 1 === fm && target.getDate() === fd) {
            const startAt = new Date();
            startAt.setDate(now.getDate() + day);
            startAt.setHours(0, 5, 0, 0);
            forecast.push({
              automation_id: a.id, automation_name: a.name,
              member_id: m.id, member_name: m.full_name,
              will_start_at: startAt.toISOString(),
              trigger_kind: a.trigger_kind,
            });
          }
        }
      }
    }
    return { pending, scheduled, forecast };
  });

export const testRunAutomation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ automation_id: z.string().uuid(), member_id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: auto, error: ae } = await context.supabase
      .from("automations").select("*").eq("id", data.automation_id).single();
    if (ae) throw new Error(ae.message);
    const graph = (auto.graph as any) ?? { nodes: [], edges: [] };
    const trigger = graph.nodes.find((n: any) => n.type === "trigger");
    // Test ignores trigger config. If there's no trigger node, fall back to the
    // first non-trigger node; otherwise follow the edge out of the trigger.
    let firstNodeId: string | null = null;
    if (trigger) {
      const firstEdge = graph.edges.find((e: any) => e.source === trigger.id);
      firstNodeId = firstEdge?.target ?? null;
    }
    if (!firstNodeId) {
      const fallback = graph.nodes.find((n: any) => n.type !== "trigger");
      firstNodeId = fallback?.id ?? null;
    }
    if (!firstNodeId) throw new Error("Automation has no steps to run");
    // Unique negative trigger_year per test run to avoid the (automation, member, year) constraint
    const trigger_year = -Math.floor(Math.random() * 1_000_000_000) - 1;
    const { data: row, error } = await context.supabase
      .from("automation_runs")
      .insert({
        automation_id: data.automation_id,
        member_id: data.member_id,
        trigger_year,
        status: "pending",
        current_node_id: firstNodeId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    // Kick the processor immediately — surface errors so the UI shows what failed.
    const { processRuns } = await import("./automation-engine.server");
    const result = await processRuns();
    // Re-fetch the run to surface its current status.
    const { data: refreshed } = await context.supabase
      .from("automation_runs")
      .select("status, last_error, current_node_id, resume_at")
      .eq("id", row.id).single();
    return { id: row.id, processed: result, run: refreshed };
  });

export const endRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("automation_runs")
      .update({
        status: "failed",
        last_error: "Ended by user",
        resume_at: null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const skipRunStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: run, error: re } = await context.supabase
      .from("automation_runs")
      .select("*, automations(graph)")
      .eq("id", data.id)
      .single();
    if (re) throw new Error(re.message);
    if (!run.current_node_id) throw new Error("Run has no current step");
    const graph: any = run.automations?.graph ?? { nodes: [], edges: [] };
    const edge = (graph.edges ?? []).find((e: any) => e.source === run.current_node_id);
    const next = edge?.target ?? null;
    await context.supabase.from("automation_run_steps").insert({
      run_id: run.id,
      node_id: run.current_node_id,
      node_kind: "wait",
      status: "success",
      message: "Skipped by user",
    });
    if (!next) {
      const { error } = await context.supabase.from("automation_runs").update({
        status: "completed", current_node_id: null, resume_at: null,
        completed_at: new Date().toISOString(),
      }).eq("id", run.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await context.supabase.from("automation_runs").update({
        current_node_id: next, resume_at: null, status: "pending",
      }).eq("id", run.id);
      if (error) throw new Error(error.message);
      // process immediately
      try {
        const { processRuns } = await import("./automation-engine.server");
        await processRuns();
      } catch { /* best-effort */ }
    }
    return { ok: true };
  });
