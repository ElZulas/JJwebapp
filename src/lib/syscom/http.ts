import { syscomApiBase } from "./config";
import { syscomGetAccessToken } from "./auth";

export class SyscomApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: string,
  ) {
    super(message);
    this.name = "SyscomApiError";
  }
}

export async function syscomFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await syscomGetAccessToken();
  if (!token) {
    throw new SyscomApiError("No se pudo obtener token de Syscom (revisa SYSCOM_CLIENT_ID/SECRET)", 401);
  }

  const url = path.startsWith("http") ? path : `${syscomApiBase()}${path.startsWith("/") ? path : `/${path}`}`;

  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  if (!res.ok) {
    throw new SyscomApiError(`Syscom API ${res.status}`, res.status, text);
  }

  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
