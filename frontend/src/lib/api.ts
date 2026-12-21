import type { AuthSession } from "./types";

const GATEWAY_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL || "http://localhost:8080";
const KEYCLOAK_URL = process.env.NEXT_PUBLIC_KEYCLOAK_URL || "http://localhost:8180";
const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "OliveSmart";
const KEYCLOAK_CLIENT = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "olivesmart-web";

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length < 2) return {};
  const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const json = atob(base64);
  return JSON.parse(json);
}

export async function loginWithKeycloak(username: string, password: string): Promise<AuthSession> {
  const url = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
  const body = new URLSearchParams({
    grant_type: "password",
    client_id: KEYCLOAK_CLIENT,
    username,
    password,
  });

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Authentification Keycloak échouée (${resp.status}): ${text}`);
  }

  const data = await resp.json();
  const payload = decodeJwtPayload(data.access_token);
  const realmRoles = ((payload.realm_access as { roles?: string[] } | undefined)?.roles || []) as string[];
  const directRoles = (Array.isArray(payload.roles) ? payload.roles : []) as string[];
  const roles = Array.from(new Set([...realmRoles, ...directRoles])).filter((r) =>
    ["FARMER", "AGRONOMIST", "DATA_SCIENTIST", "ADMIN"].includes(r.toUpperCase())
  );
  const parcelIds = Array.isArray(payload.parcel_ids) ? (payload.parcel_ids as string[]) : [];

  return {
    accessToken: data.access_token,
    username: (payload.preferred_username as string) || username,
    roles,
    parcelIds,
  };
}

export async function apiFetch<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const resp = await fetch(`${GATEWAY_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (!resp.ok) {
    let errMsg = `Erreur API (${resp.status})`;
    try {
      const errJson = await resp.json();
      errMsg = errJson.message || errJson.error || errMsg;
    } catch {
      const txt = await resp.text();
      if (txt) errMsg = txt;
    }
    throw new Error(errMsg);
  }

  const text = await resp.text();
  return text ? (JSON.parse(text) as T) : ({} as T);
}
