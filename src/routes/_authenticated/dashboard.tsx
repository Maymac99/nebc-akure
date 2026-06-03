import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Users, Workflow, Cake, Heart } from "lucide-react";
import { getDashboardStats } from "@/lib/dashboard.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Church CRM" }] }),
  component: Dashboard,
});

function Dashboard() {
  const fn = useServerFn(getDashboardStats);
  const { data } = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => fn() });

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
        <p className="text-muted-foreground mt-1">Here’s what’s happening in your church family.</p>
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

      {data?.upcoming && data.upcoming.length > 0 && (
        <Card className="p-6">
          <h2 className="font-semibold mb-4">Upcoming celebrations (next 7 days)</h2>
          <div className="divide-y">
            {data.upcoming.map((u) => (
              <div key={`${u.id}-${u.kind}`} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {u.kind === "birthday" ? <Cake className="w-4 h-4 text-chart-2" /> : <Heart className="w-4 h-4 text-chart-5" />}
                  <div>
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{u.kind}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{u.date}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}