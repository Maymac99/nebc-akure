// Parses the project's canonical full-name format:
//   LASTNAME Firstname MiddleName [(DSP)]
// Returns the derived first name (second whitespace token, or the only token),
// the cleaned full name (without the (DSP) marker), and whether the member
// is marked diaspora.
export function deriveFromFullName(fullName: string): {
  firstName: string;
  cleaned: string;
  isDiaspora: boolean;
} {
  const raw = (fullName ?? "").trim();
  const isDiaspora = /\(\s*DSP\s*\)/i.test(raw);
  const cleaned = raw.replace(/\(\s*DSP\s*\)/gi, "").replace(/\s+/g, " ").trim();
  const tokens = cleaned.split(" ").filter(Boolean);
  const firstName = tokens.length >= 2 ? tokens[1] : (tokens[0] ?? "");
  return { firstName, cleaned, isDiaspora };
}

export function applyDiasporaTag(tags: string[] | null | undefined, isDiaspora: boolean): string[] {
  const set = new Set((tags ?? []).map((t) => t.trim()).filter(Boolean));
  if (isDiaspora) set.add("diaspora");
  else set.delete("diaspora");
  return Array.from(set);
}