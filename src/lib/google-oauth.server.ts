// Server-only Google OAuth + Gmail send helpers.
import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const GMAIL_SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const SCOPES = ["https://www.googleapis.com/auth/gmail.send", "openid", "email", "profile"];

function clientCreds() {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Google OAuth not configured. Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in Secrets.");
  return { id, secret };
}

function stateSecret(): string {
  const s = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("State signing secret missing");
  return s;
}

export function signState(userId: string): string {
  const nonce = Math.random().toString(36).slice(2, 10);
  const payload = `${userId}.${nonce}`;
  const sig = createHmac("sha256", stateSecret()).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${sig}`;
}

export function verifyState(state: string): string | null {
  const parts = state.split(".");
  if (parts.length !== 3) return null;
  const [userId, nonce, sig] = parts;
  const expected = createHmac("sha256", stateSecret()).update(`${userId}.${nonce}`).digest("hex").slice(0, 32);
  try {
    if (sig.length !== expected.length) return null;
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return userId;
  } catch { return null; }
}

export function buildAuthUrl(userId: string, origin: string): string {
  const { id } = clientCreds();
  const params = new URLSearchParams({
    client_id: id,
    redirect_uri: `${origin}/api/public/google-oauth/callback`,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    state: signState(userId),
    include_granted_scopes: "true",
  });
  return `${AUTH_URL}?${params.toString()}`;
}

export async function exchangeCode(code: string, origin: string): Promise<{
  access_token: string; refresh_token: string; expires_in: number; scope: string;
}> {
  const { id, secret } = clientCreds();
  const body = new URLSearchParams({
    code, client_id: id, client_secret: secret,
    redirect_uri: `${origin}/api/public/google-oauth/callback`,
    grant_type: "authorization_code",
  });
  const res = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const json = await res.json() as any;
  if (!res.ok) throw new Error(`Token exchange failed: ${JSON.stringify(json)}`);
  return json;
}

async function fetchUserInfo(accessToken: string): Promise<{ email?: string }> {
  const res = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return {};
  return await res.json() as any;
}

export async function storeTokens(userId: string, t: { access_token: string; refresh_token: string; expires_in: number; scope: string }) {
  const info = await fetchUserInfo(t.access_token);
  const expiry = new Date(Date.now() + (t.expires_in - 60) * 1000).toISOString();
  await supabaseAdmin.from("user_google_tokens").upsert({
    user_id: userId, access_token: t.access_token, refresh_token: t.refresh_token,
    scope: t.scope, expiry, email: info.email ?? null,
  });
}

async function refreshAccessToken(refreshToken: string): Promise<{ access_token: string; expires_in: number; scope?: string }> {
  const { id, secret } = clientCreds();
  const body = new URLSearchParams({
    client_id: id, client_secret: secret, refresh_token: refreshToken, grant_type: "refresh_token",
  });
  const res = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const json = await res.json() as any;
  if (!res.ok) throw new Error(`Refresh failed: ${JSON.stringify(json)}`);
  return json;
}

async function getValidAccessToken(userId: string): Promise<{ token: string; email: string | null }> {
  const { data, error } = await supabaseAdmin.from("user_google_tokens").select("*").eq("user_id", userId).maybeSingle();
  if (error || !data) throw new Error("Google account not connected. Open Settings and connect Google.");
  const expSoon = new Date(data.expiry).getTime() < Date.now() + 30_000;
  if (!expSoon) return { token: data.access_token, email: data.email };
  const fresh = await refreshAccessToken(data.refresh_token);
  const expiry = new Date(Date.now() + (fresh.expires_in - 60) * 1000).toISOString();
  await supabaseAdmin.from("user_google_tokens").update({ access_token: fresh.access_token, expiry, scope: fresh.scope ?? data.scope }).eq("user_id", userId);
  return { token: fresh.access_token, email: data.email };
}

function b64url(s: string): string {
  return Buffer.from(s, "utf-8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function buildRfc2822(from: string, to: string, subject: string, html: string): string {
  // Wrap subject in MIME encoded-word to support unicode.
  const subj = `=?UTF-8?B?${Buffer.from(subject, "utf-8").toString("base64")}?=`;
  return [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subj}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset="UTF-8"`,
    ``,
    html,
  ].join("\r\n");
}

function encodeFromName(name: string): string {
  // RFC 2047 encoded-word for the display name; safe for unicode and commas.
  return `=?UTF-8?B?${Buffer.from(name, "utf-8").toString("base64")}?=`;
}

export async function sendGmailAs(userId: string, to: string, subject: string, html: string, fromName?: string | null): Promise<void> {
  const { token, email } = await getValidAccessToken(userId);
  const addr = email ?? "me";
  const from = fromName && fromName.trim()
    ? `${encodeFromName(fromName.trim())} <${addr}>`
    : addr;
  const raw = b64url(buildRfc2822(from, to, subject, html));
  const res = await fetch(GMAIL_SEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${body.slice(0, 240)}`);
  }
}

export async function getGoogleStatus(userId: string): Promise<{ connected: boolean; email: string | null }> {
  const { data } = await supabaseAdmin.from("user_google_tokens").select("email").eq("user_id", userId).maybeSingle();
  return { connected: !!data, email: data?.email ?? null };
}

export async function disconnectGoogleFor(userId: string): Promise<void> {
  await supabaseAdmin.from("user_google_tokens").delete().eq("user_id", userId);
}