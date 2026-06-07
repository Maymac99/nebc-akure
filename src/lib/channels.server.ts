// Server-only channel senders. Never import in client bundles.

export function formatNigerianPhone(phone: string): string {
  let p = phone.replace(/\D/g, "");
  if (p.startsWith("0")) p = "234" + p.slice(1);
  if (p.startsWith("+")) p = p.slice(1);
  return p;
}

export function applyMergeTags(template: string, member: {
  first_name: string; full_name: string; gender: string | null;
}): string {
  const title = member.gender === "male" ? "Bro" : member.gender === "female" ? "Sis" : "";
  return template
    .replace(/\{\{first_name\}\}/g, member.first_name)
    .replace(/\{\{full_name\}\}/g, member.full_name)
    .replace(/\{\{title\}\}/g, title);
}

export async function sendSms(
  settings: { termii_api_key: string | null; termii_sender_id: string | null },
  to: string, message: string
) {
  if (!settings.termii_api_key || !settings.termii_sender_id) {
    throw new Error("Termii API key / sender ID not configured in Settings.");
  }
  const phone = formatNigerianPhone(to);
  const res = await fetch("https://v3.api.termii.com/api/sms/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to: phone,
      from: settings.termii_sender_id,
      sms: message,
      type: "plain",
      channel: "generic",
      api_key: settings.termii_api_key,
    }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`Termii ${res.status}: ${body}`);
  return body;
}

export type OpenWASettings = {
  whatsapp_api_key: string | null;
  whatsapp_gateway_url: string | null;
  whatsapp_session_id: string | null;
};

export type WhatsAppTarget =
  | { kind: "phone"; value: string }
  | { kind: "group"; value: string };

function resolveOpenWA(settings: OpenWASettings) {
  const gateway = (settings.whatsapp_gateway_url || "").replace(/\/+$/, "");
  if (!gateway) throw new Error("OpenWA gateway URL not configured in Settings.");
  if (!settings.whatsapp_api_key) throw new Error("OpenWA API key not configured in Settings.");
  if (!settings.whatsapp_session_id) throw new Error("OpenWA session ID not configured in Settings.");
  return { gateway, apiKey: settings.whatsapp_api_key, sessionId: settings.whatsapp_session_id };
}

function toChatId(target: WhatsAppTarget): string {
  if (target.kind === "group") {
    const v = target.value.trim();
    return v.endsWith("@g.us") ? v : `${v}@g.us`;
  }
  const v = target.value.trim();
  if (v.endsWith("@c.us")) return v;
  return `${formatNigerianPhone(v)}@c.us`;
}

/** Strip simple HTML tags for WhatsApp text (no rich rendering). */
export function htmlToWhatsAppText(html: string): string {
  return html
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/gi, "$2 ($1)")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export async function sendWhatsApp(
  settings: OpenWASettings,
  target: WhatsAppTarget | string,
  message: string,
  mediaUrl?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const { gateway, apiKey, sessionId } = resolveOpenWA(settings);
    const t: WhatsAppTarget = typeof target === "string" ? { kind: "phone", value: target } : target;
    const chatId = toChatId(t);
    const text = htmlToWhatsAppText(message);

    const endpoint = mediaUrl
      ? `${gateway}/api/sessions/${encodeURIComponent(sessionId)}/messages/send-image`
      : `${gateway}/api/sessions/${encodeURIComponent(sessionId)}/messages/send-text`;
    const body = mediaUrl
      ? { chatId, url: mediaUrl, caption: text, filename: "image.jpg" }
      : { chatId, text };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify(body),
    });

    const raw = await response.text();
    if (!response.ok) {
      return { success: false, error: `OpenWA ${response.status}: ${raw.slice(0, 200)}` };
    }
    let parsed: any = null;
    try { parsed = JSON.parse(raw); } catch { /* non-json ok */ }
    return { success: true, messageId: parsed?.id ?? parsed?.messageId ?? parsed?.data?.id ?? undefined };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function listOpenWAGroups(
  settings: OpenWASettings
): Promise<{ id: string; name: string }[]> {
  const { gateway, apiKey, sessionId } = resolveOpenWA(settings);
  const res = await fetch(
    `${gateway}/api/sessions/${encodeURIComponent(sessionId)}/groups`,
    { headers: { "x-api-key": apiKey } }
  );
  const raw = await res.text();
  if (!res.ok) throw new Error(`OpenWA ${res.status}: ${raw.slice(0, 200)}`);
  let data: any = null;
  try { data = JSON.parse(raw); } catch { throw new Error("OpenWA returned non-JSON groups payload"); }
  const arr: any[] = Array.isArray(data) ? data : (data?.data ?? data?.groups ?? []);
  return arr
    .map((g) => ({
      id: String(g.id ?? g.groupId ?? g._serialized ?? ""),
      name: String(g.name ?? g.subject ?? g.title ?? g.id ?? "Unnamed"),
    }))
    .filter((g) => g.id);
}

export async function sendTelegram(
  settings: { telegram_bot_token: string | null; telegram_chat_id: string | null },
  html: string
) {
  if (!settings.telegram_bot_token || !settings.telegram_chat_id) {
    throw new Error("Telegram bot token / chat ID not configured in Settings.");
  }
  const res = await fetch(
    `https://api.telegram.org/bot${settings.telegram_bot_token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: settings.telegram_chat_id,
        text: html,
        parse_mode: "HTML",
      }),
    }
  );
  const body = await res.text();
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${body}`);
  return body;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
