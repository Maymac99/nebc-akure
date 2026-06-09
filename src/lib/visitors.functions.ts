import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deriveFromFullName, applyDiasporaTag } from "./member-name";

const visitorInput = z.object({
  id: z.string().uuid().optional(),
  full_name: z.string().trim().min(1).max(200),
  gender: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  purpose: z.string().trim().max(500).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(255).optional().or(z.literal("")).nullable(),
  session_id: z.string().uuid().optional().nullable(),
  mark_present: z.boolean().optional(),
});

export const listVisitors = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("visitors")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const addVisitor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => visitorInput.parse(d))
  .handler(async ({ data, context }) => {
    const payload = {
      full_name: data.full_name,
      gender: data.gender || null,
      address: data.address || null,
      purpose: data.purpose || null,
      phone: data.phone || null,
      email: data.email || null,
      first_session_id: data.session_id || null,
      status: "first_timer",
      created_by: context.userId,
    };
    const { data: row, error } = await context.supabase
      .from("visitors").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    if (data.session_id && data.mark_present) {
      await context.supabase.from("attendance_records").insert({
        session_id: data.session_id,
        visitor_id: row.id,
        status: "present",
        member_kind: "visitor",
      });
    }
    return { id: row.id };
  });

export const updateVisitor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => visitorInput.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, session_id: _s, mark_present: _m, ...rest } = data;
    const { error } = await context.supabase.from("visitors").update({
      ...rest,
      email: rest.email || null,
    }).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteVisitor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("visitors").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const promoteVisitor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      full_name: z.string().trim().min(1).max(200),
      gender: z.enum(["male", "female", "unspecified"]).default("unspecified"),
      phone: z.string().trim().max(40).optional().nullable(),
      email: z.string().trim().email().max(255).optional().or(z.literal("")).nullable(),
      address: z.string().trim().max(500).optional().nullable(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const derived = deriveFromFullName(data.full_name);
    const { data: m, error: me } = await context.supabase.from("members").insert({
      full_name: derived.cleaned || data.full_name,
      first_name: derived.firstName || data.full_name.split(" ")[0],
      gender: data.gender,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      tags: applyDiasporaTag([], derived.isDiaspora),
      created_by: context.userId,
    }).select("id").single();
    if (me) throw new Error(me.message);
    // Re-point any attendance records from visitor → new member.
    await context.supabase.from("attendance_records")
      .update({ member_id: m.id, visitor_id: null, member_kind: "member" })
      .eq("visitor_id", data.id);
    const { error: ve } = await context.supabase.from("visitors")
      .update({ status: "promoted", promoted_member_id: m.id })
      .eq("id", data.id);
    if (ve) throw new Error(ve.message);
    return { member_id: m.id };
  });