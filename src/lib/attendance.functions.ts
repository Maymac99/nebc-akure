import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const sessionInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  occurs_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const listAttendanceSessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("attendance_sessions")
      .select("id, title, occurs_on, notes, created_at")
      .order("occurs_on", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const upsertAttendanceSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sessionInput.parse(d))
  .handler(async ({ data, context }) => {
    const payload = {
      title: data.title,
      occurs_on: data.occurs_on,
      notes: data.notes || null,
      created_by: context.userId,
    };
    if (data.id) {
      const { error } = await context.supabase.from("attendance_sessions").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: row, error } = await context.supabase.from("attendance_sessions").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const deleteAttendanceSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("attendance_sessions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getAttendanceSession = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const [
      { data: session, error: se },
      { data: allMembers, error: me },
      { data: records, error: re },
      { data: visitors, error: ve },
    ] = await Promise.all([
      context.supabase.from("attendance_sessions").select("*").eq("id", data.id).single(),
      context.supabase.from("members").select("id, full_name, phone, tags, unit, department").order("full_name"),
      context.supabase.from("attendance_records").select("member_id, visitor_id, status").eq("session_id", data.id),
      context.supabase.from("visitors").select("*").neq("status", "promoted").order("full_name"),
    ]);
    if (se) throw new Error(se.message);
    if (me) throw new Error(me.message);
    if (re) throw new Error(re.message);
    if (ve) throw new Error(ve.message);
    const members = (allMembers ?? []).filter((m) => !(m.tags ?? []).includes("diaspora"));
    const diasporaMembers = (allMembers ?? []).filter((m) => (m.tags ?? []).includes("diaspora"));
    const statusByMember: Record<string, "present" | "absent"> = {};
    const statusByVisitor: Record<string, "present" | "absent"> = {};
    for (const r of records ?? []) {
      if (r.member_id) statusByMember[r.member_id] = r.status as "present" | "absent";
      if (r.visitor_id) statusByVisitor[r.visitor_id] = r.status as "present" | "absent";
    }
    return {
      session,
      members,
      diasporaMembers,
      visitors: visitors ?? [],
      statusByMember,
      statusByVisitor,
    };
  });

export const setAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      session_id: z.string().uuid(),
      member_id: z.string().uuid().optional(),
      visitor_id: z.string().uuid().optional(),
      status: z.enum(["present", "absent"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (!data.member_id && !data.visitor_id) throw new Error("member_id or visitor_id required");
    // Delete then insert: partial unique indexes make ON CONFLICT awkward across two columns.
    let q = context.supabase.from("attendance_records").delete().eq("session_id", data.session_id);
    q = data.member_id ? q.eq("member_id", data.member_id) : q.eq("visitor_id", data.visitor_id!);
    const { error: de } = await q;
    if (de) throw new Error(de.message);
    const { error } = await context.supabase.from("attendance_records").insert({
      session_id: data.session_id,
      member_id: data.member_id ?? null,
      visitor_id: data.visitor_id ?? null,
      status: data.status,
      member_kind: data.visitor_id ? "visitor" : "member",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateSessionCounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      adult_count: z.number().int().min(0).optional(),
      youth_count: z.number().int().min(0).optional(),
      teen_count: z.number().int().min(0).optional(),
      children_count: z.number().int().min(0).optional(),
      online_count: z.number().int().min(0).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { id, ...patch } = data;
    const { error } = await context.supabase.from("attendance_sessions").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getAttendanceStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: sessions, error: se }, { data: records, error: re }, { data: members, error: me }] = await Promise.all([
      context.supabase.from("attendance_sessions").select("id, title, occurs_on, adult_count, youth_count, teen_count, children_count, online_count").order("occurs_on", { ascending: false }).limit(100),
      context.supabase.from("attendance_records").select("session_id, member_id, status"),
      context.supabase.from("members").select("id, full_name").not("tags", "cs", "{diaspora}"),
    ]);
    if (se) throw new Error(se.message);
    if (re) throw new Error(re.message);
    if (me) throw new Error(me.message);

    const totalSessions = sessions?.length ?? 0;
    // per-session counts
    const perSession = (sessions ?? []).map((s) => {
      const rows = (records ?? []).filter((r) => r.session_id === s.id);
      const present = rows.filter((r) => r.status === "present").length;
      const absent = rows.filter((r) => r.status === "absent").length;
      const total = present + (s.adult_count ?? 0) + (s.youth_count ?? 0) + (s.teen_count ?? 0) + (s.children_count ?? 0) + (s.online_count ?? 0);
      return { ...s, present, absent, total };
    });
    // per-member attendance %
    const perMember = (members ?? []).map((m) => {
      const presents = (records ?? []).filter((r) => r.member_id === m.id && r.status === "present").length;
      const pct = totalSessions ? Math.round((presents / totalSessions) * 100) : 0;
      return { id: m.id, full_name: m.full_name, present: presents, total: totalSessions, pct };
    }).sort((a, b) => b.pct - a.pct);

    return { totalSessions, perSession, perMember };
  });