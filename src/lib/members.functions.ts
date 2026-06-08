import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deriveFromFullName, applyDiasporaTag } from "./member-name";

const memberInput = z.object({
  id: z.string().uuid().optional(),
  full_name: z.string().trim().min(1).max(200),
  first_name: z.string().trim().min(1).max(100),
  gender: z.enum(["male", "female", "unspecified"]),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(255).optional().or(z.literal("")).nullable(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).nullable(),
  wedding_anniversary: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  unit: z.string().trim().max(200).optional().nullable(),
  workplace: z.string().trim().max(200).optional().nullable(),
  marital_status: z.string().trim().max(40).optional().nullable(),
  department: z.string().trim().max(200).optional().nullable(),
  membership_class: z.string().trim().max(100).optional().nullable(),
});

export const listMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("members")
      .select("*")
      .order("full_name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getMember = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("members").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    return row;
  });

export const upsertMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => memberInput.parse(d))
  .handler(async ({ data, context }) => {
    const derived = deriveFromFullName(data.full_name);
    const payload = {
      ...data,
      full_name: derived.cleaned || data.full_name,
      first_name: derived.firstName || data.first_name,
      tags: applyDiasporaTag(data.tags, derived.isDiaspora),
      email: data.email || null,
      date_of_birth: data.date_of_birth || null,
      wedding_anniversary: data.wedding_anniversary || null,
      phone: data.phone || null,
      address: data.address || null,
      notes: data.notes || null,
      unit: data.unit || null,
      workplace: data.workplace || null,
      marital_status: data.marital_status || null,
      department: data.department || null,
      membership_class: data.membership_class || null,
      created_by: context.userId,
    };
    if (data.id) {
      const { error } = await context.supabase.from("members").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: row, error } = await context.supabase.from("members").insert(payload).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("members").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const bulkInsertMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ members: z.array(memberInput).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const rows = data.members.map((m) => {
      const d2 = deriveFromFullName(m.full_name);
      return ({
      ...m,
      full_name: d2.cleaned || m.full_name,
      first_name: d2.firstName || m.first_name,
      tags: applyDiasporaTag(m.tags, d2.isDiaspora),
      email: m.email || null,
      date_of_birth: m.date_of_birth || null,
      wedding_anniversary: m.wedding_anniversary || null,
      phone: m.phone || null,
      address: m.address || null,
      notes: m.notes || null,
      unit: m.unit || null,
      workplace: m.workplace || null,
      marital_status: m.marital_status || null,
      department: m.department || null,
      membership_class: m.membership_class || null,
      created_by: context.userId,
    });
    });
    const { error, count } = await context.supabase.from("members").insert(rows, { count: "exact" });
    if (error) throw new Error(error.message);
    return { inserted: count ?? rows.length };
  });

/**
 * Re-derive first_name and the `diaspora` tag for every member, based on
 * the canonical "LASTNAME Firstname MiddleName (DSP)" full-name format.
 */
export const normalizeAllMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: members, error } = await context.supabase
      .from("members")
      .select("id, full_name, first_name, tags");
    if (error) throw new Error(error.message);
    let updated = 0, diaspora = 0;
    for (const m of members ?? []) {
      const d = deriveFromFullName(m.full_name);
      const nextTags = applyDiasporaTag(m.tags ?? [], d.isDiaspora);
      const nextFirst = d.firstName || m.first_name;
      const nextFull = d.cleaned || m.full_name;
      const tagsChanged =
        nextTags.length !== (m.tags ?? []).length ||
        nextTags.some((t, i) => t !== (m.tags ?? [])[i]);
      if (nextFirst === m.first_name && nextFull === m.full_name && !tagsChanged) continue;
      const { error: ue } = await context.supabase
        .from("members")
        .update({ first_name: nextFirst, full_name: nextFull, tags: nextTags })
        .eq("id", m.id);
      if (!ue) {
        updated++;
        if (d.isDiaspora) diaspora++;
      }
    }
    return { updated, diaspora };
  });