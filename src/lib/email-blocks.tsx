// Shared email block types + HTML renderer. Safe in both client and server.

export type EmailBlock =
  | { id: string; type: "heading"; text: string; level?: 1 | 2 | 3; align?: "left" | "center" | "right"; color?: string }
  | { id: string; type: "text"; text: string; align?: "left" | "center" | "right"; color?: string }
  | { id: string; type: "image"; src: string; alt?: string; width?: number; align?: "left" | "center" | "right"; href?: string }
  | { id: string; type: "button"; text: string; href: string; bgColor?: string; color?: string; align?: "left" | "center" | "right" }
  | { id: string; type: "divider"; color?: string }
  | { id: string; type: "spacer"; height?: number };

export type EmailContent = {
  subject?: string;
  preheader?: string;
  blocks: EmailBlock[];
  bgColor?: string;
  contentBgColor?: string;
};

function esc(s: string = ""): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function nl2br(s: string): string {
  return esc(s).replace(/\n/g, "<br/>");
}

export function renderBlock(b: EmailBlock): string {
  switch (b.type) {
    case "heading": {
      const tag = `h${b.level ?? 1}`;
      const sizes = { 1: 28, 2: 22, 3: 18 } as const;
      const size = sizes[b.level ?? 1];
      return `<${tag} style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:${size}px;font-weight:700;line-height:1.25;text-align:${b.align ?? "left"};color:${b.color ?? "#111111"}">${esc(b.text)}</${tag}>`;
    }
    case "text":
      return `<p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.55;text-align:${b.align ?? "left"};color:${b.color ?? "#333333"}">${nl2br(b.text)}</p>`;
    case "image": {
      const img = `<img src="${esc(b.src)}" alt="${esc(b.alt ?? "")}" width="${b.width ?? 560}" style="display:block;max-width:100%;height:auto;border:0;margin:${b.align === "center" ? "0 auto" : b.align === "right" ? "0 0 0 auto" : "0"}"/>`;
      const wrapped = b.href ? `<a href="${esc(b.href)}" target="_blank">${img}</a>` : img;
      return `<div style="text-align:${b.align ?? "left"};margin:0 0 16px">${wrapped}</div>`;
    }
    case "button": {
      const bg = b.bgColor ?? "#2563eb";
      const color = b.color ?? "#ffffff";
      return `<div style="text-align:${b.align ?? "left"};margin:0 0 16px"><a href="${esc(b.href)}" target="_blank" style="display:inline-block;padding:12px 24px;background:${bg};color:${color};font-family:Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none;border-radius:6px">${esc(b.text)}</a></div>`;
    }
    case "divider":
      return `<hr style="border:0;border-top:1px solid ${b.color ?? "#e5e7eb"};margin:16px 0"/>`;
    case "spacer":
      return `<div style="height:${b.height ?? 24}px;line-height:${b.height ?? 24}px;font-size:1px">&nbsp;</div>`;
  }
}

export function renderEmail(content: EmailContent): { html: string; plainText: string } {
  const blocks = content.blocks ?? [];
  const inner = blocks.map(renderBlock).join("\n");
  const preheader = content.preheader
    ? `<div style="display:none;font-size:1px;color:${content.contentBgColor ?? "#ffffff"};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">${esc(content.preheader)}</div>`
    : "";

  const html = `<!doctype html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(content.subject ?? "")}</title></head>
<body style="margin:0;padding:0;background:${content.bgColor ?? "#f3f4f6"};font-family:Arial,sans-serif">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${content.bgColor ?? "#f3f4f6"};padding:24px 0">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background:${content.contentBgColor ?? "#ffffff"};border-radius:8px;max-width:600px">
      <tr><td style="padding:32px 28px">
${inner}
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;

  const plainText = blocks.map((b) => {
    if (b.type === "heading" || b.type === "text") return b.text;
    if (b.type === "button") return `${b.text}: ${b.href}`;
    if (b.type === "image") return b.alt || b.src;
    if (b.type === "divider") return "----------";
    return "";
  }).filter(Boolean).join("\n\n");

  return { html, plainText };
}

export function applyMergeTagsToContent<T extends EmailContent>(content: T, member: { first_name: string; full_name: string; gender: string | null }): T {
  const title = member.gender === "male" ? "Bro" : member.gender === "female" ? "Sis" : "";
  const replace = (s: string) => s
    .replace(/\{\{first_name\}\}/g, member.first_name)
    .replace(/\{\{full_name\}\}/g, member.full_name)
    .replace(/\{\{title\}\}/g, title);
  const blocks = (content.blocks ?? []).map((b) => {
    const c: any = { ...b };
    if ("text" in c && typeof c.text === "string") c.text = replace(c.text);
    if (c.type === "image") c.alt = c.alt ? replace(c.alt) : c.alt;
    if (c.type === "button" || c.type === "image") c.href = c.href ? replace(c.href) : c.href;
    return c;
  });
  return {
    ...content,
    subject: content.subject ? replace(content.subject) : content.subject,
    preheader: content.preheader ? replace(content.preheader) : content.preheader,
    blocks,
  };
}

export function newBlock(type: EmailBlock["type"]): EmailBlock {
  const id = `b_${Math.random().toString(36).slice(2, 9)}`;
  switch (type) {
    case "heading": return { id, type, text: "Happy Birthday, {{first_name}}!", level: 1, align: "center" };
    case "text": return { id, type, text: "May this new year of your life be filled with God's grace and blessing." };
    case "image": return { id, type, src: "https://placehold.co/600x240?text=Image", width: 560, align: "center" };
    case "button": return { id, type, text: "Visit our website", href: "https://example.com", align: "center" };
    case "divider": return { id, type };
    case "spacer": return { id, type, height: 24 };
  }
}