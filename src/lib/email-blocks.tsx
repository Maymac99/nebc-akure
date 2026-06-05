// Shared email block types + HTML renderer. Safe in both client and server.
// Schema: rows -> columns -> blocks. Legacy `blocks` (no rows) auto-wrapped.

export type Align = "left" | "center" | "right";

export type BlockStyle = {
  marginTop?: number;
  marginBottom?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number | string;
};

export type SocialLink = { name: string; url: string; icon_url: string };

export type EmailBlock =
  | { id: string; type: "heading"; text: string; level?: 1 | 2 | 3; align?: Align; color?: string; style?: BlockStyle }
  | { id: string; type: "text"; text: string; align?: Align; color?: string; style?: BlockStyle }
  | { id: string; type: "image"; src: string; alt?: string; width?: number; align?: Align; href?: string; style?: BlockStyle }
  | { id: string; type: "button"; text: string; href: string; bgColor?: string; color?: string; align?: Align; style?: BlockStyle }
  | { id: string; type: "divider"; color?: string; style?: BlockStyle }
  | { id: string; type: "spacer"; height?: number; style?: BlockStyle }
  | { id: string; type: "social-follow"; links: SocialLink[]; align?: Align; iconSize?: number; gap?: number; style?: BlockStyle }
  | { id: string; type: "social-share"; url: string; networks: ("facebook"|"twitter"|"linkedin"|"whatsapp"|"telegram"|"email")[]; align?: Align; iconSize?: number; gap?: number; style?: BlockStyle }
  | { id: string; type: "html"; html: string; style?: BlockStyle };

export type BoxStyle = {
  bgColor?: string;
  padding?: number;
  margin?: number;
  borderWidth?: number;
  borderColor?: string;
  borderRadius?: number;
};

export type EmailColumn = {
  id: string;
  blocks: EmailBlock[];
  style?: BoxStyle;
  width?: number; // optional fixed width fraction (1..12)
};

export type EmailRow = {
  id: string;
  columns: EmailColumn[];
  style?: BoxStyle;
};

export type EmailContent = {
  subject?: string;
  preheader?: string;
  bgColor?: string;
  contentBgColor?: string;
  rows?: EmailRow[];
  /** Legacy flat blocks – auto-wrapped into a single row/column. */
  blocks?: EmailBlock[];
  /** If set, raw HTML overrides the rows renderer. */
  rawHtml?: string;
};

const uid = (p = "x") => `${p}_${Math.random().toString(36).slice(2, 9)}`;

function esc(s: string = ""): string {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function nl2br(s: string): string { return esc(s).replace(/\n/g, "<br/>"); }

/** If the value already contains HTML tags, return as-is; otherwise escape + nl2br. */
function richText(s: string): string {
  if (s == null) return "";
  return /<[a-zA-Z][^>]*>/.test(s) ? s : nl2br(s);
}

function blockStyleCss(s?: BlockStyle): string {
  if (!s) return "";
  const p: string[] = [];
  if (typeof s.marginTop === "number") p.push(`margin-top:${s.marginTop}px`);
  if (typeof s.marginBottom === "number") p.push(`margin-bottom:${s.marginBottom}px`);
  if (typeof s.fontSize === "number") p.push(`font-size:${s.fontSize}px`);
  if (s.fontFamily) p.push(`font-family:${s.fontFamily}`);
  if (s.fontWeight !== undefined) p.push(`font-weight:${s.fontWeight}`);
  return p.join(";");
}

/** Ensure content has a rows[] shape. Wraps legacy `blocks` into one row. */
export function normalizeContent(c: EmailContent | null | undefined): EmailContent {
  const base: EmailContent = c ? { ...c } : {};
  if (!base.rows || !Array.isArray(base.rows) || base.rows.length === 0) {
    const blocks = base.blocks ?? [];
    base.rows = [{
      id: uid("row"),
      columns: [{ id: uid("col"), blocks }],
    }];
  }
  base.blocks = undefined;
  return base;
}

export function renderBlock(b: EmailBlock): string {
  const extra = blockStyleCss((b as any).style);
  const ex = extra ? `;${extra}` : "";
  switch (b.type) {
    case "heading": {
      const tag = `h${b.level ?? 1}`;
      const sizes = { 1: 28, 2: 22, 3: 18 } as const;
      const size = sizes[b.level ?? 1];
      return `<${tag} style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:${size}px;font-weight:700;line-height:1.25;text-align:${b.align ?? "left"};color:${b.color ?? "#111111"}${ex}">${richText(b.text)}</${tag}>`;
    }
    case "text":
      return `<p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.55;text-align:${b.align ?? "left"};color:${b.color ?? "#333333"}${ex}">${richText(b.text)}</p>`;
    case "image": {
      const img = `<img src="${esc(b.src)}" alt="${esc(b.alt ?? "")}" width="${b.width ?? 560}" style="display:block;max-width:100%;height:auto;border:0;margin:${b.align === "center" ? "0 auto" : b.align === "right" ? "0 0 0 auto" : "0"}"/>`;
      const wrapped = b.href ? `<a href="${esc(b.href)}" target="_blank">${img}</a>` : img;
      return `<div style="text-align:${b.align ?? "left"};margin:0 0 16px${ex}">${wrapped}</div>`;
    }
    case "button": {
      const bg = b.bgColor ?? "#2563eb";
      const color = b.color ?? "#ffffff";
      return `<div style="text-align:${b.align ?? "left"};margin:0 0 16px${ex}"><a href="${esc(b.href)}" target="_blank" style="display:inline-block;padding:12px 24px;background:${bg};color:${color};font-family:Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none;border-radius:6px${ex}">${richText(b.text)}</a></div>`;
    }
    case "divider":
      return `<hr style="border:0;border-top:1px solid ${b.color ?? "#e5e7eb"};margin:16px 0"/>`;
    case "spacer":
      return `<div style="height:${b.height ?? 24}px;line-height:${b.height ?? 24}px;font-size:1px">&nbsp;</div>`;
    case "social-follow": {
      const size = b.iconSize ?? 28;
      const gap = b.gap ?? 10;
      const items = (b.links ?? []).map((l) =>
        `<a href="${esc(l.url)}" target="_blank" style="display:inline-block;margin:0 ${gap/2}px;text-decoration:none"><img src="${esc(l.icon_url)}" alt="${esc(l.name)}" width="${size}" height="${size}" style="display:inline-block;border:0;width:${size}px;height:${size}px"/></a>`
      ).join("");
      return `<div style="text-align:${b.align ?? "center"};margin:0 0 16px${ex}">${items}</div>`;
    }
    case "social-share": {
      const size = b.iconSize ?? 28;
      const gap = b.gap ?? 10;
      const url = encodeURIComponent(b.url || "");
      const map: Record<string,{href:string;icon:string;alt:string}> = {
        facebook: { href: `https://www.facebook.com/sharer/sharer.php?u=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/733/733547.png", alt: "Share on Facebook" },
        twitter:  { href: `https://twitter.com/intent/tweet?url=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/5968/5968830.png", alt: "Share on X" },
        linkedin: { href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/174/174857.png", alt: "Share on LinkedIn" },
        whatsapp: { href: `https://api.whatsapp.com/send?text=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/733/733585.png", alt: "Share on WhatsApp" },
        telegram: { href: `https://t.me/share/url?url=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/2111/2111646.png", alt: "Share on Telegram" },
        email:    { href: `mailto:?body=${url}`, icon: "https://cdn-icons-png.flaticon.com/512/732/732200.png", alt: "Share via Email" },
      };
      const items = (b.networks ?? []).map((n) => {
        const m = map[n]; if (!m) return "";
        return `<a href="${m.href}" target="_blank" style="display:inline-block;margin:0 ${gap/2}px;text-decoration:none"><img src="${m.icon}" alt="${m.alt}" width="${size}" height="${size}" style="display:inline-block;border:0;width:${size}px;height:${size}px"/></a>`;
      }).join("");
      return `<div style="text-align:${b.align ?? "center"};margin:0 0 16px${ex}">${items}</div>`;
    }
    case "html":
      return b.html ?? "";
  }
}

function boxStyleCss(s?: BoxStyle): string {
  if (!s) return "";
  const parts: string[] = [];
  if (s.bgColor) parts.push(`background:${s.bgColor}`);
  if (typeof s.padding === "number") parts.push(`padding:${s.padding}px`);
  if (typeof s.margin === "number") parts.push(`margin:${s.margin}px`);
  if (s.borderWidth && s.borderColor) parts.push(`border:${s.borderWidth}px solid ${s.borderColor}`);
  if (typeof s.borderRadius === "number") parts.push(`border-radius:${s.borderRadius}px`);
  return parts.join(";");
}

export function renderColumn(col: EmailColumn): string {
  const inner = (col.blocks ?? []).map(renderBlock).join("\n");
  const style = boxStyleCss(col.style) || "padding:8px";
  return `<td valign="top" style="${style};vertical-align:top" data-col-id="${col.id}">${inner}</td>`;
}

export function renderRow(row: EmailRow): string {
  const cols = (row.columns ?? []).map(renderColumn).join("");
  const style = boxStyleCss(row.style);
  const inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" data-row-id="${row.id}"><tr>${cols}</tr></table>`;
  return style ? `<div style="${style}">${inner}</div>` : inner;
}

export function renderEmail(content: EmailContent): { html: string; plainText: string } {
  const c = normalizeContent(content);

  // raw-HTML override
  if (c.rawHtml && c.rawHtml.trim()) {
    return { html: c.rawHtml, plainText: stripHtml(c.rawHtml) };
  }

  const inner = (c.rows ?? []).map(renderRow).join("\n");
  const preheader = c.preheader
    ? `<div style="display:none;font-size:1px;color:${c.contentBgColor ?? "#ffffff"};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">${esc(c.preheader)}</div>`
    : "";

  const html = `<!doctype html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(c.subject ?? "")}</title></head>
<body style="margin:0;padding:0;background:${c.bgColor ?? "#f3f4f6"};font-family:Arial,sans-serif">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${c.bgColor ?? "#f3f4f6"};padding:24px 0">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background:${c.contentBgColor ?? "#ffffff"};border-radius:8px;max-width:600px">
      <tr><td style="padding:16px 12px">
${inner}
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;

  return { html, plainText: plainTextFromContent(c) };
}

function plainTextFromContent(c: EmailContent): string {
  const out: string[] = [];
  for (const row of c.rows ?? []) {
    for (const col of row.columns ?? []) {
      for (const b of col.blocks ?? []) {
        if (b.type === "heading" || b.type === "text") out.push(stripHtml(b.text));
        else if (b.type === "button") out.push(`${stripHtml(b.text)}: ${b.href}`);
        else if (b.type === "image") out.push(b.alt || b.src);
        else if (b.type === "divider") out.push("----------");
        else if (b.type === "social-follow") out.push((b.links ?? []).map((l) => `${l.name}: ${l.url}`).join("\n"));
        else if (b.type === "social-share") out.push(`Share: ${b.url}`);
        else if (b.type === "html") out.push(stripHtml(b.html));
      }
    }
  }
  return out.filter(Boolean).join("\n\n");
}

function stripHtml(s: string): string {
  return s.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function applyMergeTagsToContent<T extends EmailContent>(content: T, member: { first_name: string; full_name: string; gender: string | null }): T {
  const title = member.gender === "male" ? "Bro" : member.gender === "female" ? "Sis" : "";
  const r = (s: string) => s
    .replace(/\{\{first_name\}\}/g, member.first_name)
    .replace(/\{\{full_name\}\}/g, member.full_name)
    .replace(/\{\{title\}\}/g, title);

  const c = normalizeContent(content);
  const rows = (c.rows ?? []).map((row) => ({
    ...row,
    columns: (row.columns ?? []).map((col) => ({
      ...col,
      blocks: (col.blocks ?? []).map((b): EmailBlock => {
        const x: any = { ...b };
        if ("text" in x && typeof x.text === "string") x.text = r(x.text);
        if (x.type === "image") { x.alt = x.alt ? r(x.alt) : x.alt; x.href = x.href ? r(x.href) : x.href; }
        if (x.type === "button") x.href = x.href ? r(x.href) : x.href;
        if (x.type === "html") x.html = r(x.html);
        return x;
      }),
    })),
  }));

  return {
    ...content,
    rows,
    blocks: undefined,
    subject: c.subject ? r(c.subject) : c.subject,
    preheader: c.preheader ? r(c.preheader) : c.preheader,
    rawHtml: c.rawHtml ? r(c.rawHtml) : c.rawHtml,
  } as T;
}

export function newBlock(type: EmailBlock["type"]): EmailBlock {
  const id = uid("b");
  switch (type) {
    case "heading": return { id, type, text: "Happy Birthday, {{first_name}}!", level: 1, align: "center" };
    case "text": return { id, type, text: "May this new year of your life be filled with God's grace and blessing." };
    case "image": return { id, type, src: "https://placehold.co/600x240?text=Image", width: 560, align: "center" };
    case "button": return { id, type, text: "Visit our website", href: "https://example.com", align: "center" };
    case "divider": return { id, type };
    case "spacer": return { id, type, height: 24 };
    case "social-follow": return { id, type, links: [], align: "center", iconSize: 28, gap: 10 };
    case "social-share": return { id, type, url: "", networks: ["facebook","twitter","whatsapp","email"], align: "center", iconSize: 28, gap: 10 };
    case "html": return { id, type, html: "<p>Raw HTML…</p>" };
  }
}

export function newColumn(blocks: EmailBlock[] = []): EmailColumn {
  return { id: uid("col"), blocks, style: { padding: 8 } };
}
export function newRow(columnCount = 1): EmailRow {
  return {
    id: uid("row"),
    columns: Array.from({ length: columnCount }, () => newColumn()),
    style: { padding: 0 },
  };
}

/* ------------------------------ HTML → blocks ------------------------------ */

/**
 * Best-effort HTML → EmailRow[] parser. Recognizes the structure emitted by
 * renderEmail (tables with data-row-id / data-col-id). Falls back to a single
 * row with one column containing an "html" passthrough block so nothing is lost.
 * Browser-only (uses DOMParser). On the server, returns null.
 */
export function parseHtmlToRows(html: string): EmailRow[] | null {
  if (typeof DOMParser === "undefined") return null;
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const rowEls = Array.from(doc.querySelectorAll("[data-row-id]"));
    if (rowEls.length > 0) {
      const rows: EmailRow[] = [];
      for (const rEl of rowEls) {
        const colEls = Array.from(rEl.querySelectorAll("[data-col-id]"));
        const columns: EmailColumn[] = colEls.map((c) => ({
          id: uid("col"),
          style: { padding: 8 },
          blocks: blocksFromElement(c as HTMLElement),
        }));
        rows.push({ id: uid("row"), columns: columns.length ? columns : [newColumn()] });
      }
      return rows;
    }
    // No recognized structure -> wrap whole body as one html block.
    const body = doc.body?.innerHTML ?? html;
    return [{ id: uid("row"), columns: [{ id: uid("col"), style: { padding: 8 }, blocks: [{ id: uid("b"), type: "html", html: body }] }] }];
  } catch {
    return null;
  }
}

function blocksFromElement(root: HTMLElement): EmailBlock[] {
  const out: EmailBlock[] = [];
  const children = Array.from(root.children) as HTMLElement[];
  for (const el of children) {
    const tag = el.tagName.toLowerCase();
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      out.push({ id: uid("b"), type: "heading", level: Number(tag[1]) as 1 | 2 | 3, text: el.textContent ?? "", align: (el.style.textAlign as Align) || "left", color: el.style.color || undefined });
    } else if (tag === "p") {
      out.push({ id: uid("b"), type: "text", text: el.textContent ?? "", align: (el.style.textAlign as Align) || "left", color: el.style.color || undefined });
    } else if (tag === "hr") {
      out.push({ id: uid("b"), type: "divider" });
    } else if (tag === "div" && el.querySelector("img")) {
      const img = el.querySelector("img") as HTMLImageElement;
      const a = el.querySelector("a") as HTMLAnchorElement | null;
      out.push({ id: uid("b"), type: "image", src: img.getAttribute("src") || "", alt: img.getAttribute("alt") || "", width: Number(img.getAttribute("width")) || 560, align: (el.style.textAlign as Align) || "left", href: a?.getAttribute("href") || undefined });
    } else if (tag === "div" && el.querySelector("a")) {
      const a = el.querySelector("a") as HTMLAnchorElement;
      out.push({ id: uid("b"), type: "button", text: a.textContent ?? "", href: a.getAttribute("href") || "#", align: (el.style.textAlign as Align) || "left", bgColor: a.style.background || undefined, color: a.style.color || undefined });
    } else if (tag === "div") {
      const h = parseInt(el.style.height || "0", 10);
      if (h > 0) out.push({ id: uid("b"), type: "spacer", height: h });
      else out.push({ id: uid("b"), type: "html", html: el.outerHTML });
    } else {
      out.push({ id: uid("b"), type: "html", html: el.outerHTML });
    }
  }
  if (out.length === 0) out.push({ id: uid("b"), type: "html", html: root.innerHTML });
  return out;
}