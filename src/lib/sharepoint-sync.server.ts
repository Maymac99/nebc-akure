// Server-only SharePoint sync. Pulls the church Excel file and upserts members.
import * as XLSX from "xlsx";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { deriveFromFullName, applyDiasporaTag } from "./member-name";

// User-provided shared Excel URL.
const SHARED_FILE_URL =
  "https://testfutaedu-my.sharepoint.com/:x:/g/personal/adewuyisvg173964_futa_edu_ng/IQB5978tT0s7Q4-zK1V5x3PcAfgqW92dNAHi-t2JBtuTcA4";

// Download an anonymously-shared SharePoint/OneDrive file by following the
// redirect chain manually while harvesting the tenantanon FedAuth cookie.
// No SharePoint connector / auth required as long as the link is "Anyone with the link".
async function downloadExcel(): Promise<ArrayBuffer> {
  const jar = new Map<string, string>();
  const applyCookies = (headers: Headers) => {
    const list = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
    for (const c of list) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  };
  const cookieHeader = () => Array.from(jar, ([k, v]) => `${k}=${v}`).join("; ");

  let url = SHARED_FILE_URL + "?download=1";
  for (let i = 0; i < 12; i++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: {
        ...(jar.size ? { cookie: cookieHeader() } : {}),
        "user-agent": "Mozilla/5.0 (compatible; ChurchCRM/1.0)",
      },
    });
    applyCookies(res.headers);
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error(`SharePoint redirect missing Location header (status ${res.status})`);
      url = new URL(loc, url).toString();
      continue;
    }
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`SharePoint download failed (${res.status}): ${body.slice(0, 200)}`);
    }
    return await res.arrayBuffer();
  }
  throw new Error("SharePoint download failed: too many redirects");
}

type RawRow = Record<string, string | number | undefined | null>;

function normPhone(p: unknown): string {
  if (p == null) return "";
  let s = String(p).trim().replace(/\D/g, "");
  if (s.startsWith("0")) s = "234" + s.slice(1);
  // Nigerian mobile numbers stored without the leading 0 (Excel strips it).
  if (s.length === 10 && !s.startsWith("234")) s = "234" + s;
  return s;
}
function pick(r: RawRow, keys: string[]): string {
  for (const k of Object.keys(r)) {
    const lk = k.toLowerCase().trim();
    if (keys.some((c) => lk === c || lk.includes(c))) {
      const v = r[k];
      if (v != null && String(v).trim()) return String(v).trim();
    }
  }
  return "";
}
function parseDate(s: string): string | null {
  if (!s) return null;
  // We only keep month + day. Year is normalized to 2000 (a leap year so 02-29 is valid).
  const mkMD = (mm: number, dd: number): string | null => {
    if (!mm || !dd || mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return `2000-${String(mm).padStart(2,"0")}-${String(dd).padStart(2,"0")}`;
  };
  // Excel serial date number?
  const n = Number(s);
  if (!isNaN(n) && n > 20000 && n < 60000) {
    const d = XLSX.SSF.parse_date_code(n);
    if (d) return mkMD(d.m, d.d);
  }
  // dd/mm or dd-mm (no year)
  let m = s.match(/^(\d{1,2})[\/\-\s](\d{1,2})$/);
  if (m) return mkMD(Number(m[2]), Number(m[1]));
  // dd/mm/yyyy or dd-mm-yyyy — drop the year
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) return mkMD(Number(m[2]), Number(m[1]));
  // "12 March" / "March 12" / "12-Mar"
  const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  const lower = s.toLowerCase();
  const mi = months.findIndex((mo) => lower.includes(mo));
  if (mi >= 0) {
    const dm = lower.match(/\d{1,2}/);
    if (dm) return mkMD(mi + 1, Number(dm[0]));
  }
  // Fallback: let Date parse it but discard the year
  const d = new Date(s);
  if (!isNaN(d.getTime())) return mkMD(d.getMonth() + 1, d.getDate());
  return null;
}

type ParsedMember = {
  full_name: string;
  first_name: string;
  gender: "male" | "female" | "unspecified";
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  wedding_anniversary: string | null;
  address: string | null;
  tags: string[];
  unit: string | null;
  workplace: string | null;
  marital_status: string | null;
  department: string | null;
  membership_class: string | null;
};

function parseRows(rows: RawRow[]): ParsedMember[] {
  const out: ParsedMember[] = [];
  for (const r of rows) {
    const rawFull = pick(r, ["full name","name","fullname"]);
    if (!rawFull) continue;
    const d = deriveFromFullName(rawFull);
    const full_name = d.cleaned || rawFull;
    const first_name = d.firstName || pick(r, ["first name","firstname"]) || rawFull.split(/\s+/)[0];
    const g = pick(r, ["gender","sex"]).toLowerCase();
    const gender: ParsedMember["gender"] = g.startsWith("m") ? "male" : g.startsWith("f") ? "female" : "unspecified";
    const phone = normPhone(pick(r, ["phone","mobile","contact","tel","number"]));
    const email = pick(r, ["email","e-mail","mail"]).toLowerCase() || "";
    const dob = parseDate(pick(r, ["date of birth","birth","dob","birthday"]));
    const anniv = parseDate(pick(r, ["anniversary","wedding"]));
    const address = pick(r, ["address","location"]) || null;
    const tagsRaw = pick(r, ["tag","tags","group","category","department","unit"]);
    const baseTags = tagsRaw ? tagsRaw.split(/[,;|\/]/).map((t) => t.trim()).filter(Boolean).slice(0, 20) : [];
    const tags = applyDiasporaTag(baseTags, d.isDiaspora);
    const unit = pick(r, ["unit","willing to join"]) || null;
    const workplace = pick(r, ["workplace","occupation","work"]) || null;
    const marital_status = (pick(r, ["marital"]) || "").toLowerCase() || null;
    const department = pick(r, ["department"]) || null;
    const membership_class = pick(r, ["membership class","membership","class"]) || null;
    out.push({
      full_name, first_name, gender,
      phone: phone || null,
      email: email || null,
      date_of_birth: dob, wedding_anniversary: anniv,
      address, tags,
      unit, workplace, marital_status, department, membership_class,
    });
  }
  return out;
}

/** Children inherit parent contact: same phone group → empty email gets parent email. */
function inheritFromParent(members: ParsedMember[]): { members: ParsedMember[]; inherited: number } {
  const byPhone = new Map<string, ParsedMember[]>();
  for (const m of members) {
    if (!m.phone) continue;
    const arr = byPhone.get(m.phone) ?? [];
    arr.push(m); byPhone.set(m.phone, arr);
  }
  let inherited = 0;
  for (const [, group] of byPhone) {
    if (group.length < 2) continue;
    const parentEmail = group.find((g) => !!g.email)?.email;
    if (!parentEmail) continue;
    for (const m of group) {
      if (!m.email) { m.email = parentEmail; inherited++; }
    }
  }
  return { members, inherited };
}

export async function syncFromSharepoint(userId: string): Promise<{
  total: number; added: number; updated: number; inherited: number; skipped: number;
}> {
  const buf = await downloadExcel();
  const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) throw new Error("Workbook has no sheets");
  const json = XLSX.utils.sheet_to_json<RawRow>(wb.Sheets[firstSheet], { defval: "" });
  const parsed = parseRows(json);
  const { members, inherited } = inheritFromParent(parsed);

  // Load existing for matching by phone + full_name.
  const { data: existing } = await supabaseAdmin
    .from("members").select("id, full_name, phone");
  const key = (n: string, p: string | null) => `${n.toLowerCase().trim()}|${normPhone(p ?? "")}`;
  const existingMap = new Map<string, string>();
  for (const e of existing ?? []) existingMap.set(key(e.full_name, e.phone), e.id);

  let added = 0, updated = 0, skipped = 0;
  for (const m of members) {
    if (!m.full_name || !m.first_name) { skipped++; continue; }
    const k = key(m.full_name, m.phone);
    const id = existingMap.get(k);
    const payload = { ...m, created_by: userId };
    if (id) {
      const { error } = await supabaseAdmin.from("members").update(payload).eq("id", id);
      if (!error) updated++; else skipped++;
    } else {
      const { error } = await supabaseAdmin.from("members").insert(payload);
      if (!error) added++; else skipped++;
    }
  }

  return { total: members.length, added, updated, inherited, skipped };
}