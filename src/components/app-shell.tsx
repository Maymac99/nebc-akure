import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Church, Users, Workflow, Settings, History, LogOut, LayoutDashboard, Send, ClipboardCheck, UserCog } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { currentUserPermissions } from "@/lib/users.functions";

type Role = "admin" | "ushering_head" | "visitation" | "first_timer_lead";

const nav: Array<{ to: string; label: string; icon: any; allow: Role[] }> = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, allow: ["admin"] },
  { to: "/members", label: "Members", icon: Users, allow: ["admin"] },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck, allow: ["admin", "ushering_head", "visitation"] },
  { to: "/automations", label: "Automations", icon: Workflow, allow: ["admin"] },
  { to: "/campaigns", label: "Campaigns", icon: Send, allow: ["admin"] },
  { to: "/runs", label: "Run history", icon: History, allow: ["admin"] },
  { to: "/users", label: "Users & roles", icon: UserCog, allow: ["admin"] },
  { to: "/settings", label: "Settings", icon: Settings, allow: ["admin"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const permsFn = useServerFn(currentUserPermissions);
  const { data: perms } = useQuery({ queryKey: ["my-perms"], queryFn: () => permsFn() });
  const roles = (perms?.roles ?? ["admin"]) as Role[]; // optimistic before load
  const visible = nav.filter((n) => n.allow.some((r) => roles.includes(r)));

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border">
        <div className="p-6 flex items-center gap-3 border-b border-sidebar-border">
          <div className="w-10 h-10 rounded-xl bg-sidebar-primary text-sidebar-primary-foreground flex items-center justify-center">
            <Church className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold leading-tight">Nebc Akure CRM</p>
            <p className="text-xs text-sidebar-foreground/70">Admin console</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {visible.map(({ to, label, icon: Icon }) => {
            const active = location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <Button variant="ghost" size="sm" className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" onClick={signOut}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}