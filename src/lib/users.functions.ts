import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const APP_ROLES = ["admin", "ushering_head", "visitation", "first_timer_lead"] as const;
type AppRole = typeof APP_ROLES[number];

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Admin role required");
}

export const currentUserPermissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    const roles = (data ?? []).map((r) => r.role as AppRole);
    return { roles };
  });

export const listAppUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [{ data: profiles, error: pe }, { data: roles, error: re }] = await Promise.all([
      context.supabase.from("profiles").select("id, email, display_name").order("display_name"),
      context.supabase.from("user_roles").select("user_id, role"),
    ]);
    if (pe) throw new Error(pe.message);
    if (re) throw new Error(re.message);
    const map = new Map<string, AppRole[]>();
    for (const r of roles ?? []) {
      const arr = map.get(r.user_id) ?? [];
      arr.push(r.role as AppRole);
      map.set(r.user_id, arr);
    }
    return (profiles ?? []).map((p) => ({ ...p, roles: map.get(p.id) ?? [] }));
  });

export const inviteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      email: z.string().trim().email().max(255),
      display_name: z.string().trim().min(1).max(120),
      roles: z.array(z.enum(APP_ROLES)).min(1).max(APP_ROLES.length),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error: ie } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      data: { full_name: data.display_name },
    });
    if (ie) throw new Error(ie.message);
    const userId = invited.user!.id;
    // Ensure profile exists (handle_new_user trigger normally fires on signup; invite path is fine too).
    await supabaseAdmin.from("profiles").upsert(
      { id: userId, email: data.email, display_name: data.display_name },
      { onConflict: "id" },
    );
    // Replace roles.
    await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
    await supabaseAdmin.from("user_roles").insert(
      data.roles.map((role) => ({ user_id: userId, role })),
    );
    return { id: userId };
  });

export const setUserRoles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      user_id: z.string().uuid(),
      roles: z.array(z.enum(APP_ROLES)).min(0).max(APP_ROLES.length),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.user_id);
    if (data.roles.length > 0) {
      await supabaseAdmin.from("user_roles").insert(
        data.roles.map((role) => ({ user_id: data.user_id, role })),
      );
    }
    return { ok: true };
  });

export const removeUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string }) =>
    z.object({ user_id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.user_id === context.userId) throw new Error("You can't remove yourself");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });