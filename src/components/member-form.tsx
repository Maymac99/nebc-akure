import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { upsertMember } from "@/lib/members.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { toast } from "sonner";

type Member = {
  id?: string;
  full_name: string;
  first_name: string;
  gender: "male" | "female" | "unspecified";
  phone?: string | null;
  email?: string | null;
  date_of_birth?: string | null;
  wedding_anniversary?: string | null;
  address?: string | null;
  notes?: string | null;
  tags?: string[];
  unit?: string | null;
  workplace?: string | null;
  marital_status?: string | null;
  department?: string | null;
  membership_class?: string | null;
};

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function MonthDayPicker({ value, onChange }: { value: string | null | undefined; onChange: (v: string | null) => void }) {
  // value is "YYYY-MM-DD" — year is always 2000, ignored on display.
  const [, m, d] = (value ?? "").split("-");
  const month = m ?? "";
  const day = d ?? "";
  const setPart = (nextMonth: string, nextDay: string) => {
    if (!nextMonth || !nextDay) { onChange(null); return; }
    onChange(`2000-${nextMonth.padStart(2,"0")}-${nextDay.padStart(2,"0")}`);
  };
  const daysInMonth = month ? new Date(2000, Number(month), 0).getDate() : 31;
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select value={month} onValueChange={(v) => setPart(v, day)}>
        <SelectTrigger><SelectValue placeholder="Month"/></SelectTrigger>
        <SelectContent>
          {MONTHS.map((name, i) => (
            <SelectItem key={i} value={String(i+1).padStart(2,"0")}>{name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={day} onValueChange={(v) => setPart(month, v)} disabled={!month}>
        <SelectTrigger><SelectValue placeholder="Day"/></SelectTrigger>
        <SelectContent>
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
            <SelectItem key={n} value={String(n).padStart(2,"0")}>{n}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function MemberForm({ member }: { member?: Member }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const save = useServerFn(upsertMember);
  const [m, setM] = useState<Member>(member ?? {
    full_name: "", first_name: "", gender: "unspecified",
    phone: "", email: "", date_of_birth: "", wedding_anniversary: "",
    address: "", notes: "", tags: [],
    unit: "", workplace: "", marital_status: "", department: "", membership_class: "",
  });
  const [tagInput, setTagInput] = useState("");

  const mut = useMutation({
    mutationFn: () => save({ data: m as any }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["members"] });
      toast.success("Member saved");
      navigate({ to: "/members" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addTag = () => {
    const t = tagInput.trim(); if (!t) return;
    if (!(m.tags ?? []).includes(t)) setM({ ...m, tags: [...(m.tags ?? []), t] });
    setTagInput("");
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); mut.mutate(); }} className="max-w-3xl mx-auto p-8 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{m.id ? "Edit member" : "Add member"}</h1>
      </header>

      <Card className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input required value={m.full_name} onChange={(e) => {
              const fn = e.target.value;
              setM({ ...m, full_name: fn, first_name: m.first_name || fn.split(" ")[0] || "" });
            }} />
          </div>
          <div className="space-y-2">
            <Label>First name *</Label>
            <Input required value={m.first_name} onChange={(e) => setM({ ...m, first_name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Gender</Label>
            <Select value={m.gender} onValueChange={(v) => setM({ ...m, gender: v as Member["gender"] })}>
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male (Bro)</SelectItem>
                <SelectItem value="female">Female (Sis)</SelectItem>
                <SelectItem value="unspecified">Unspecified</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Phone No</Label>
            <Input value={m.phone ?? ""} placeholder="0813…" onChange={(e) => setM({ ...m, phone: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input type="email" value={m.email ?? ""} onChange={(e) => setM({ ...m, email: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Date of birth (month & day)</Label>
            <MonthDayPicker value={m.date_of_birth} onChange={(v) => setM({ ...m, date_of_birth: v })} />
          </div>
          <div className="space-y-2">
            <Label>Wedding anniversary (month & day)</Label>
            <MonthDayPicker value={m.wedding_anniversary} onChange={(v) => setM({ ...m, wedding_anniversary: v })} />
          </div>
          <div className="space-y-2">
            <Label>Marital status</Label>
            <Select value={m.marital_status ?? ""} onValueChange={(v) => setM({ ...m, marital_status: v })}>
              <SelectTrigger><SelectValue placeholder="Select"/></SelectTrigger>
              <SelectContent>
                <SelectItem value="single">Single</SelectItem>
                <SelectItem value="married">Married</SelectItem>
                <SelectItem value="engaged">Engaged</SelectItem>
                <SelectItem value="widowed">Widowed</SelectItem>
                <SelectItem value="divorced">Divorced</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Unit / Willing to join</Label>
            <Input value={m.unit ?? ""} onChange={(e) => setM({ ...m, unit: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Department</Label>
            <Input value={m.department ?? ""} onChange={(e) => setM({ ...m, department: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Workplace / Occupation</Label>
            <Input value={m.workplace ?? ""} onChange={(e) => setM({ ...m, workplace: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Membership class</Label>
            <Input value={m.membership_class ?? ""} onChange={(e) => setM({ ...m, membership_class: e.target.value })} />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Residential address</Label>
          <Input value={m.address ?? ""} onChange={(e) => setM({ ...m, address: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea rows={3} value={m.notes ?? ""} onChange={(e) => setM({ ...m, notes: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>Tags</Label>
          <div className="flex gap-2">
            <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              placeholder="e.g. choir, deacon, youth"/>
            <Button type="button" variant="outline" onClick={addTag}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(m.tags ?? []).map((t) => (
              <Badge key={t} variant="secondary" className="gap-1">
                {t}
                <button type="button" onClick={() => setM({ ...m, tags: (m.tags ?? []).filter((x) => x !== t) })}>
                  <X className="w-3 h-3"/>
                </button>
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => navigate({ to: "/members" })}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save member"}</Button>
      </div>
    </form>
  );
}