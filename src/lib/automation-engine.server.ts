// Server-only automation execution engine.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendSms, sendTelegram, sendWhatsApp, applyMergeTags, escapeHtml } from "./channels.server";
import { applyMergeTagsToContent, renderEmail, type EmailContent } from "./email-blocks";
import { sendGmailAs } from "./google-oauth.server";
import { normalizeWait, computeResumeAt, describeWait } from "./wait-utils";

type GraphNode = { id: string; type: string; data: any };
type Graph = { nodes: GraphNode[]; edges: { id: string; source: string; target: string }[] };

function nextNodeId(graph: Graph, fromId: string): string | null {
  const e = graph.edges.find((x) => x.source === fromId);
  return e?.target ?? null;
}
function getNode(graph: Graph, id: string): GraphNode | null {
  return graph.nodes.find((n) => n.id === id) ?? null;
}

/**
 * Scan all enabled automations and enqueue runs for members whose
 * birthday / anniversary falls on (today - offset_days) for this year.
 */
export async function scanAndEnqueue(): Promise<{ enqueued: number }> {
  const { data: automations, error: ae } = await supabaseAdmin
    .from("automations").select("*").eq("enabled", true);
  if (ae) throw new Error(ae.message);
  if (!automations?.length) return { enqueued: 0 };

  const { data: members, error: me } = await supabaseAdmin
    .from("members").select("id, date_of_birth, wedding_anniversary");
  if (me) throw new Error(me.message);

  const today = new Date();
  let enqueued = 0;

  for (const a of automations) {
    if (a.trigger_kind === "birthday" || a.trigger_kind === "anniversary") {
    const target = new Date();
    target.setDate(today.getDate() + a.trigger_offset_days);
    const m = target.getMonth() + 1;
    const d = target.getDate();

    for (const mem of members ?? []) {
      const field = a.trigger_kind === "birthday" ? mem.date_of_birth : mem.wedding_anniversary;
      if (!field) continue;
      const [, fm, fd] = field.split("-").map(Number);
      if (fm !== m || fd !== d) continue;

      const graph = a.graph as Graph;
      const trigger = graph.nodes.find((n) => n.type === "trigger");
      if (!trigger) continue;
      const first = nextNodeId(graph, trigger.id);
      if (!first) continue;

      const { error } = await supabaseAdmin.from("automation_runs").insert({
        automation_id: a.id,
        member_id: mem.id,
        trigger_year: today.getFullYear(),
        status: "pending",
        current_node_id: first,
      });
      if (!error) enqueued++;
      // duplicate key (already queued this year) is fine — silently skip
    }
  } else if (a.trigger_kind === "tag_added") {
    // For tag-based triggers, you would need event-driven logic
    // This is more complex and requires webhook/event system
    // For now, you can implement a manual trigger or scheduled check
  } else if (a.trigger_kind === "tag_removed") {
    // For tag-based triggers, you would need event-driven logic
    // This is more complex and requires webhook/event system
    // For now, you can implement a manual trigger or scheduled check
  } else if (a.trigger_kind === "member_joined") {
    // Check for recently added members (e.g., added in last 24 hours)
    // This requires tracking member creation timestamps
  }
  }
  return { enqueued };
}

/**
 * Process pending runs: advance each through its node chain.
 * A wait node sets status=running + resume_at; the next tick picks it up.
 */
export async function processRuns(): Promise<{ processed: number; completed: number; failed: number }> {
  const now = new Date().toISOString();
  const { data: runs, error } = await supabaseAdmin
    .from("automation_runs")
    .select("*, automations(*), members(*)")
    .in("status", ["pending", "running"])
    .or(`resume_at.is.null,resume_at.lte.${now}`)
    .limit(50);
  if (error) throw new Error(error.message);

  const { data: settings, error: se } = await supabaseAdmin.from("app_settings").select("*").eq("id", 1).single();
  if (se) throw new Error(se.message);

  let completed = 0, failed = 0;
  for (const run of runs ?? []) {
    try {
      await runOneStep(run, settings);
    } catch (e) {
      await supabaseAdmin.from("automation_runs").update({
        status: "failed", last_error: e instanceof Error ? e.message : String(e),
        completed_at: new Date().toISOString(),
      }).eq("id", run.id);
      failed++;
    }
  }
  // count fresh completions
  return { processed: runs?.length ?? 0, completed, failed };
}

async function runOneStep(run: any, settings: any) {
  const graph = run.automations.graph as Graph;
  const member = run.members;
  const nodeId: string | null = run.current_node_id;
  if (!nodeId) {
    await supabaseAdmin.from("automation_runs").update({
      status: "completed", completed_at: new Date().toISOString(),
    }).eq("id", run.id);
    return;
  }
  const node = getNode(graph, nodeId);
  if (!node) {
    await supabaseAdmin.from("automation_runs").update({
      status: "failed", last_error: `Node ${nodeId} not found in graph`,
      completed_at: new Date().toISOString(),
    }).eq("id", run.id);
    return;
  }

  if (node.type === "wait") {
    const cfg = normalizeWait(node.data);
    const resumeAt = computeResumeAt(cfg).toISOString();
    const next = nextNodeId(graph, node.id);
    await supabaseAdmin.from("automation_run_steps").insert({
      run_id: run.id, node_id: node.id, node_kind: "wait", status: "success",
      message: describeWait(cfg) + ` (resume ${resumeAt})`,
    });
    await supabaseAdmin.from("automation_runs").update({
      status: "running", current_node_id: next, resume_at: resumeAt,
    }).eq("id", run.id);
    return;
  }

  // Action nodes — execute then advance
  let stepStatus: "success" | "failed" = "success";
  let stepMessage = "";
  try {
    if (node.type === "sms") {
      if (!member.phone) throw new Error("Member has no phone");
      const msg = applyMergeTags(node.data?.message ?? "", member);
      await sendSms(settings, member.phone, msg);
      stepMessage = `Sent SMS to ${member.phone}`;
    } else if (node.type === "whatsapp") {
      const targetKind = node.data?.target_kind === "group" ? "group" : "phone";
      const raw = node.data?.message ?? node.data?.html ?? "";
      const msg = applyMergeTags(raw, member);
      let target: { kind: "phone" | "group"; value: string };
      if (targetKind === "group") {
        const gid = node.data?.group_id;
        if (!gid) throw new Error("WhatsApp step has no group selected");
        target = { kind: "group", value: String(gid) };
      } else {
        if (!member.phone) throw new Error("Member has no phone");
        target = { kind: "phone", value: member.phone };
      }
      const { success, error } = await sendWhatsApp(settings, target, msg);
      if (!success) throw new Error(error || "WhatsApp send failed");
      stepMessage = targetKind === "group"
        ? `Sent WhatsApp to group ${node.data?.group_name ?? node.data?.group_id}`
        : `Sent WhatsApp to ${member.phone}`;
    } else if (node.type === "telegram") {
      const html = applyMergeTags(node.data?.html ?? "", {
        ...member,
        first_name: escapeHtml(member.first_name),
        full_name: escapeHtml(member.full_name),
      });
      await sendTelegram(settings, html);
      stepMessage = "Posted Telegram notification";
    } else if (node.type === "email") {
      if (!member.email) throw new Error("Member has no email");
      const merged = applyMergeTagsToContent((node.data ?? { blocks: [] }) as EmailContent, member);
      const { html } = renderEmail(merged);
      if (!html) throw new Error("Empty email content");
      const { data: auto } = await supabaseAdmin.from("automations").select("created_by").eq("id", run.automation_id).maybeSingle();
      if (!auto?.created_by) throw new Error("Automation has no creator — cannot send email.");
      const subject = merged.subject || "Notification";
      await sendGmailAs(auto.created_by, member.email, subject, html);
      stepMessage = `Sent email to ${member.email}`;
    }
  } catch (e) {
    stepStatus = "failed";
    stepMessage = e instanceof Error ? e.message : String(e);
  }

  await supabaseAdmin.from("automation_run_steps").insert({
    run_id: run.id,
    node_id: node.id,
    node_kind: node.type as any,
    status: stepStatus,
    message: stepMessage,
  });

  if (stepStatus === "failed") {
    await supabaseAdmin.from("automation_runs").update({
      status: "failed", last_error: stepMessage, completed_at: new Date().toISOString(),
    }).eq("id", run.id);
    return;
  }

  const next = nextNodeId(graph, node.id);
  if (!next) {
    await supabaseAdmin.from("automation_runs").update({
      status: "completed", current_node_id: null, resume_at: null, completed_at: new Date().toISOString(),
    }).eq("id", run.id);
  } else {
    await supabaseAdmin.from("automation_runs").update({
      current_node_id: next, resume_at: null, status: "running",
    }).eq("id", run.id);
  }
}
