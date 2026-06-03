import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const [{ count: memberCount }, { count: automationCount }, { data: members }] = await Promise.all([
      supabase.from("members").select("id", { count: "exact", head: true }),
      supabase.from("automations").select("id", { count: "exact", head: true }),
      supabase.from("members").select("id, full_name, date_of_birth, wedding_anniversary"),
    ]);

    const today = new Date();
    const in7 = new Date(); in7.setDate(today.getDate() + 7);
    const upcoming: { id: string; full_name: string; kind: "birthday" | "anniversary"; date: string }[] = [];
    let birthdaysThisWeek = 0;
    let anniversariesThisWeek = 0;

    const inRange = (m: string, d: string) => {
      const cur = new Date(today.getFullYear(), Number(m) - 1, Number(d));
      if (cur < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
        cur.setFullYear(today.getFullYear() + 1);
      }
      return cur <= in7 ? cur : null;
    };

    (members ?? []).forEach((m) => {
      if (m.date_of_birth) {
        const [, mo, da] = m.date_of_birth.split("-");
        const d = inRange(mo, da);
        if (d) { birthdaysThisWeek++; upcoming.push({ id: m.id, full_name: m.full_name, kind: "birthday", date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) }); }
      }
      if (m.wedding_anniversary) {
        const [, mo, da] = m.wedding_anniversary.split("-");
        const d = inRange(mo, da);
        if (d) { anniversariesThisWeek++; upcoming.push({ id: m.id, full_name: m.full_name, kind: "anniversary", date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) }); }
      }
    });

    upcoming.sort((a, b) => a.date.localeCompare(b.date));

    return {
      memberCount: memberCount ?? 0,
      automationCount: automationCount ?? 0,
      birthdaysThisWeek,
      anniversariesThisWeek,
      upcoming: upcoming.slice(0, 10),
    };
  });