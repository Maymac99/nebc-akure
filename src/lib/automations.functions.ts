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
    const { data, error } = await context.supabase
      .from("automation_runs")
      .select("*, members(full_name), automations(name)")
      .in("status", ["pending", "running"])
      .order("resume_at", { ascending: true, nullsFirst: true })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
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
    if (!trigger) throw new Error("Automation has no trigger node");
    const firstEdge = graph.edges.find((e: any) => e.source === trigger.id);
    if (!firstEdge) throw new Error("Trigger is not connected to any step");
    // Unique negative trigger_year per test run to avoid the (automation, member, year) constraint
    const trigger_year = -Math.floor(Math.random() * 1_000_000_000) - 1;
    const { data: row, error } = await context.supabase
      .from("automation_runs")
      .insert({
        automation_id: data.automation_id,
        member_id: data.member_id,
        trigger_year,
        status: "pending",
        current_node_id: firstEdge.target,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    // Kick the processor immediately
    try {
      const { processRuns } = await import("./automation-engine.server");
      await processRuns();
    } catch { /* best-effort */ }
    return { id: row.id };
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
