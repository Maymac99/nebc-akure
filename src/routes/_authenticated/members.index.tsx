import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState, useRef } from "react";
import { listMembers, deleteMember, bulkInsertMembers, normalizeAllMembers } from "@/lib/members.functions";
import { syncMembersFromSharepoint } from "@/lib/sharepoint-sync.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Eye, Plus, Search, Cake, Heart, Phone, Mail, Pencil, Trash2, Upload, Download, RefreshCw, Wand2 } from "lucide-react";
import { toast } from "sonner";
import Papa from "papaparse";

  // 1. Import the modal at the top
import { MemberProfileModal } from "@/components/member-profile-modal";

export const Route = createFileRoute("/_authenticated/members/")({
  head: () => ({ meta: [{ title: "Members — Nebc Akure CRM" }] }),
  component: MembersPage,
});




function MembersPage() {
  const list = useServerFn(listMembers);
  const del = useServerFn(deleteMember);
  const bulk = useServerFn(bulkInsertMembers);
  const syncSp = useServerFn(syncMembersFromSharepoint);
  const normalizeFn = useServerFn(normalizeAllMembers);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["members"], queryFn: () => list() });
  const [q, setQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
type MemberRow = NonNullable<typeof data>[number];
const [selectedMember, setSelectedMember] = useState<MemberRow | null>(null);
const [isModalOpen, setIsModalOpen] = useState(false);

  // 3. Add handler function
const handleViewProfile = (member: MemberRow) => {
  setSelectedMember(member);
  setIsModalOpen(true);
};

  const syncMut = useMutation({
    mutationFn: () => syncSp({}),
    onSuccess: (r) => {
      toast.success(`SharePoint sync: ${r.added} added, ${r.updated} updated, ${r.inherited} inherited parent email${r.skipped ? `, ${r.skipped} skipped` : ""}.`);
      qc.invalidateQueries({ queryKey: ["members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const normalizeMut = useMutation({
    mutationFn: () => normalizeFn({}),
    onSuccess: (r) => {
      toast.success(`Normalized ${r.updated} members (${r.diaspora} tagged diaspora).`);
      qc.invalidateQueries({ queryKey: ["members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["members"] }); toast.success("Member deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    if (!s) return data;
    return data.filter((m) =>
      m.full_name.toLowerCase().includes(s) ||
      (m.phone ?? "").toLowerCase().includes(s) ||
      (m.email ?? "").toLowerCase().includes(s) ||
      (m.tags ?? []).some((t) => t.toLowerCase().includes(s))
    );
  }, [data, q]);

  const exportCsv = () => {
    const csv = Papa.unparse((data ?? []).map((m) => ({
      full_name: m.full_name, first_name: m.first_name, gender: m.gender,
      phone: m.phone, email: m.email, date_of_birth: m.date_of_birth,
      wedding_anniversary: m.wedding_anniversary, address: m.address,
      notes: m.notes, tags: (m.tags ?? []).join("|"),
    })));
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `members-${new Date().toISOString().slice(0,10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    Papa.parse(f, {
      header: true, skipEmptyLines: true,
      complete: async (res) => {
        try {
          const members = (res.data as Record<string, string>[]).map((r) => ({
            full_name: r.full_name?.trim() || "",
            first_name: r.first_name?.trim() || r.full_name?.split(" ")[0] || "",
            gender: ((r.gender || "unspecified").toLowerCase() as "male" | "female" | "unspecified"),
            phone: r.phone || null,
            email: r.email || null,
            date_of_birth: r.date_of_birth || null,
            wedding_anniversary: r.wedding_anniversary || null,
            address: r.address || null,
            notes: r.notes || null,
            tags: r.tags ? r.tags.split("|").map((t) => t.trim()).filter(Boolean) : [],
          })).filter((m) => m.full_name && m.first_name);
          if (!members.length) { toast.error("No valid rows found"); return; }
          const out = await bulk({ data: { members } });
          toast.success(`Imported ${out.inserted} members`);
          qc.invalidateQueries({ queryKey: ["members"] });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Import failed");
        }
      },
    });
    e.target.value = "";
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Members</h1>
          <p className="text-muted-foreground">Your church directory.</p>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={onImport} />
          <Button variant="outline" disabled={syncMut.isPending} onClick={() => syncMut.mutate()}>
            <RefreshCw className={`w-4 h-4 mr-2 ${syncMut.isPending ? "animate-spin" : ""}`}/>
            {syncMut.isPending ? "Syncing…" : "Sync from SharePoint"}
          </Button>
          <Button variant="outline" disabled={normalizeMut.isPending} onClick={() => normalizeMut.mutate()}>
            <Wand2 className="w-4 h-4 mr-2"/>
            {normalizeMut.isPending ? "Normalizing…" : "Normalize names & tags"}
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="w-4 h-4 mr-2"/>Import CSV</Button>
          <Button variant="outline" onClick={exportCsv}><Download className="w-4 h-4 mr-2"/>Export</Button>
          <Link to="/members/new"><Button><Plus className="w-4 h-4 mr-2"/>Add member</Button></Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by name, phone, email or tag…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </Card>

      <Card className="divide-y">
        {isLoading && <div className="p-8 text-center text-muted-foreground">Loading…</div>}
        {!isLoading && filtered.length === 0 && (
          <div className="p-12 text-center text-muted-foreground">
            <p>No members yet. Add your first member or import a CSV.</p>
          </div>
        )}
        {filtered.map((m) => (
          <div key={m.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
            <div className="flex-1 cursor-pointer" onClick={() => handleViewProfile(m)}>
              <div className="flex items-center gap-2">
                <p className="font-medium">{m.full_name}</p>
                {(m.tags ?? []).map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1 flex-wrap">
                {m.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3"/>{m.phone}</span>}
                {m.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3"/>{m.email}</span>}
                {m.date_of_birth && <span className="flex items-center gap-1"><Cake className="w-3 h-3"/>{formatMD(m.date_of_birth)}</span>}
                {m.wedding_anniversary && <span className="flex items-center gap-1"><Heart className="w-3 h-3"/>{formatMD(m.wedding_anniversary)}</span>}
              </div>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => handleViewProfile(m)}>
                <Eye className="w-4 h-4"/>
              </Button>
              <Link to="/members/$id" params={{ id: m.id }}><Button size="icon" variant="ghost"><Pencil className="w-4 h-4"/></Button></Link>
              <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete ${m.full_name}?`)) delMut.mutate(m.id); }}>
                <Trash2 className="w-4 h-4 text-destructive"/>
              </Button>
            </div>
          </div>
        ))}
      </Card>
      <MemberProfileModal
        member={selectedMember}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onEdit={(member) => navigate({ to: "/members/$id", params: { id: member.id } })}
      />
    </div>
  );
}

function formatMD(date: string) {
  const [, m, d] = date.split("-");
  return new Date(2000, Number(m) - 1, Number(d)).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
