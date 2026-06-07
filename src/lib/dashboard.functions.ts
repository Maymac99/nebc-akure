import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { filter?: "week" | "month" | "all" } | undefined) =>
    z.object({ filter: z.enum(["week", "month", "all"]).default("week") }).parse(d ?? {})
  )
  .handler(async ({ context, data }) => {
    const { filter } = data;
    const { supabase } = context;
    const [{ count: memberCount }, { count: automationCount }, { data: members }] = await Promise.all([
      supabase.from("members").select("id", { count: "exact", head: true }),
      supabase.from("automations").select("id", { count: "exact", head: true }),
      supabase.from("members").select("id, full_name, date_of_birth, wedding_anniversary, phone, email"),
    ]);

    const today = new Date();
    
    // Calculate date range based on filter
    let endDate = new Date();
    if (filter === "week") {
      endDate.setDate(today.getDate() + 7);
    } else if (filter === "month") {
      endDate.setMonth(today.getMonth() + 1);
      endDate.setDate(0); // Last day of current month
    } else {
      endDate.setFullYear(today.getFullYear() + 1); // Full year
    }

    const upcoming: { 
      id: string; 
      full_name: string; 
      kind: "birthday" | "anniversary"; 
      date: string;
      phone?: string | null;
      email?: string | null;
    }[] = [];
    let birthdaysThisWeek = 0;
    let anniversariesThisWeek = 0;

    const inRange = (m: string, d: string, rangeEnd: Date) => {
      const cur = new Date(today.getFullYear(), Number(m) - 1, Number(d));
      if (cur < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
        cur.setFullYear(today.getFullYear() + 1);
      }
      return cur <= rangeEnd ? cur : null;
    };

    // For week count, use 7 days
    const weekEnd = new Date();
    weekEnd.setDate(today.getDate() + 7);

    (members ?? []).forEach((m) => {
      if (m.date_of_birth) {
        const [, mo, da] = m.date_of_birth.split("-");
        const d = inRange(mo, da, endDate);
        if (d) { 
          // Count for week
          const weekD = inRange(mo, da, weekEnd);
          if (weekD) birthdaysThisWeek++;
          
          upcoming.push({ 
            id: m.id, 
            full_name: m.full_name, 
            kind: "birthday", 
            date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            phone: m.phone,
            email: m.email,
          }); 
        }
      }
      if (m.wedding_anniversary) {
        const [, mo, da] = m.wedding_anniversary.split("-");
        const d = inRange(mo, da, endDate);
        if (d) { 
          // Count for week
          const weekD = inRange(mo, da, weekEnd);
          if (weekD) anniversariesThisWeek++;
          
          upcoming.push({ 
            id: m.id, 
            full_name: m.full_name, 
            kind: "anniversary", 
            date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            phone: m.phone,
            email: m.email,
          }); 
        }
      }
    });

    upcoming.sort((a, b) => a.date.localeCompare(b.date));

    return {
      memberCount: memberCount ?? 0,
      automationCount: automationCount ?? 0,
      birthdaysThisWeek,
      anniversariesThisWeek,
      upcoming: upcoming.slice(0, 50), // Show more items when filtering
    };
  });
