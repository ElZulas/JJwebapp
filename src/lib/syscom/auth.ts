import { isSyscomConfigured, syscomOAuthUrl } from "./config";
import type { SyscomTokenResponse } from "./types";

let tokenCache: { value: string; expiresAt: number } | null = null;

export async function syscomGetAccessToken(): Promise<string | null> {
  if (!isSyscomConfigured()) return null;

  const now = Date.now();
  if (tokenCache && now < tokenCache.expiresAt - 60_000) {
    return tokenCache.value;
  }

  const clientId = process.env.SYSCOM_CLIENT_ID!.trim();
  const clientSecret = process.env.SYSCOM_CLIENT_SECRET!.trim();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "client_credentials",
  });

  const res = await fetch(syscomOAuthUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const t = await res.text();
    console.error("[syscom] oauth failed", res.status, t);
    return null;
  }

  const json = (await res.json()) as SyscomTokenResponse;
  if (!json.access_token) return null;

  tokenCache = {
    value: json.access_token,
    expiresAt: now + Math.max(300, json.expires_in ?? 3600) * 1000,
  };

  return tokenCache.value;
}
