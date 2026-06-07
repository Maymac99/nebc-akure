import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Workflow, Cake, Heart } from "lucide-react";
import { getDashboardStats } from "@/lib/dashboard.functions";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Nebc Akure CRM" }] }),
  component: Dashboard,
});

type CelebrationFilter = "all" | "week" | "month";

function Dashboard() {
  const fn = useServerFn(getDashboardStats);
  const [celebrationFilter, setCelebrationFilter] = useState<CelebrationFilter>("week");
  const { data } = useQuery({ queryKey: ["dashboard-stats", celebrationFilter], queryFn: () => fn({ data: { filter: celebrationFilter } }) });

  const stats = [
    { label: "Members", value: data?.memberCount ?? "—", icon: Users, to: "/members", color: "bg-chart-1/15 text-chart-1" },
    { label: "Automations", value: data?.automationCount ?? "—", icon: Workflow, to: "/automations", color: "bg-chart-3/15 text-chart-3" },
    { label: "Birthdays this week", value: data?.birthdaysThisWeek ?? "—", icon: Cake, to: "/members", color: "bg-chart-2/15 text-chart-2" },
    { label: "Anniversaries this week", value: data?.anniversariesThisWeek ?? "—", icon: Heart, to: "/members", color: "bg-chart-5/15 text-chart-5" },
  ];

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header>
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening in your church family.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to}>
            <Card className="p-5 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-3xl font-bold mt-1">{s.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.color}`}>
                  <s.icon className="w-5 h-5" />
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Celebrations Section with Filters */}
      {data?.upcoming && data.upcoming.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-semibold text-lg">Upcoming celebrations</h2>
            <div className="flex gap-2">
              <Button
                variant={celebrationFilter === "week" ? "default" : "outline"}
                size="sm"
                onClick={() => setCelebrationFilter("week")}
              >
                This Week
              </Button>
              <Button
                variant={celebrationFilter === "month" ? "default" : "outline"}
                size="sm"
                onClick={() => setCelebrationFilter("month")}
              >
                This Month
              </Button>
              <Button
                variant={celebrationFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setCelebrationFilter("all")}
              >
                All
              </Button>
            </div>
          </div>
          <div className="divide-y">
            {data.upcoming.map((u) => (
              <div key={`${u.id}-${u.kind}`} className="py-3 flex items-center justify-between hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3 flex-1">
                  {u.kind === "birthday" ? <Cake className="w-4 h-4 text-chart-2" /> : <Heart className="w-4 h-4 text-chart-5" />}
                  <div className="flex-1">
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{u.kind}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {u.phone && <p className="text-xs text-muted-foreground">{u.phone}</p>}
                  {u.email && <p className="text-xs text-muted-foreground">{u.email}</p>}
                  <p className="text-sm text-muted-foreground whitespace-nowrap">{u.date}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
