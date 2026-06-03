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