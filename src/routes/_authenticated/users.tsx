import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { listAppUsers, inviteUser, setUserRoles, removeUser } from "@/lib/users.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "Users & roles — Nebc Akure CRM" }] }),
  component: UsersPage,
});

const ROLES = [
  { value: "admin", label: "Admin", desc: "Full access" },
  { value: "ushering_head", label: "Ushering Head", desc: "Manages attendance" },
  { value: "visitation", label: "Visitation", desc: "Views attendance & absentees" },
  { value: "first_timer_lead", label: "First Timer Lead", desc: "Manages first timers" },
] as const;

function UsersPage() {
  const listFn = useServerFn(listAppUsers);
  const inviteFn = useServerFn(inviteUser);
  const setRolesFn = useServerFn(setUserRoles);
  const removeFn = useServerFn(removeUser);
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["app-users"], queryFn: () => listFn() });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", display_name: "", roles: [] as string[] });

  const invite = useMutation({
    mutationFn: () => inviteFn({ data: form as any }),
    onSuccess: () => {
      toast.success("Invitation sent");
      setOpen(false);
      setForm({ email: "", display_name: "", roles: [] });
      qc.invalidateQueries({ queryKey: ["app-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateRoles = useMutation({
    mutationFn: (v: { user_id: string; roles: string[] }) => setRolesFn({ data: v as any }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["app-users"] }); toast.success("Roles updated"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (user_id: string) => removeFn({ data: { user_id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["app-users"] }); toast.success("User removed"); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (error) return <div className="p-8 text-destructive">{(error as Error).message}</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Users & roles</h1>
          <p className="text-muted-foreground">Invite users and assign what they can manage.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-2"/>Invite user</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Invite a new user</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Display name</Label><Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })}/></div>
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}/></div>
              <div className="space-y-2">
                <Label>Roles</Label>
                {ROLES.map((r) => (
                  <label key={r.value} className="flex items-start gap-2 cursor-pointer">
                    <Checkbox checked={form.roles.includes(r.value)} onCheckedChange={(c) => {
                      setForm({
                        ...form,
                        roles: c ? [...form.roles, r.value] : form.roles.filter((x) => x !== r.value),
                      });
                    }}/>
                    <div>
                      <p className="text-sm font-medium">{r.label}</p>
                      <p className="text-xs text-muted-foreground">{r.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button disabled={!form.email || !form.display_name || form.roles.length === 0 || invite.isPending}
                onClick={() => invite.mutate()}>
                {invite.isPending ? "Sending…" : "Send invite"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && <Card className="p-8 text-center text-muted-foreground">Loading…</Card>}

      <Card className="divide-y">
        {(data ?? []).map((u: any) => (
          <div key={u.id} className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <p className="font-medium">{u.display_name ?? u.email}</p>
              <p className="text-xs text-muted-foreground">{u.email}</p>
              <div className="flex gap-1 mt-2 flex-wrap">
                {u.roles.length === 0 && <Badge variant="outline">no role</Badge>}
                {u.roles.map((r: string) => <Badge key={r} variant="secondary">{r}</Badge>)}
              </div>
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              {ROLES.map((r) => {
                const has = u.roles.includes(r.value);
                return (
                  <Button key={r.value} size="sm" variant={has ? "default" : "outline"}
                    onClick={() => updateRoles.mutate({
                      user_id: u.id,
                      roles: has ? u.roles.filter((x: string) => x !== r.value) : [...u.roles, r.value],
                    })}>
                    {r.label}
                  </Button>
                );
              })}
              <Button size="icon" variant="ghost" onClick={() => { if (confirm("Remove this user?")) remove.mutate(u.id); }}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            </div>
          </div>
        ))}
        {(data ?? []).length === 0 && !isLoading && (
          <div className="p-12 text-center text-muted-foreground">No users yet.</div>
        )}
      </Card>
    </div>
  );
}