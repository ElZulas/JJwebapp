export function isFirestoreQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: number | string; message?: string; details?: string };
  if (e.code === 8 || e.code === "RESOURCE_EXHAUSTED") return true;
  const msg = `${e.message ?? ""} ${e.details ?? ""}`;
  return msg.includes("RESOURCE_EXHAUSTED") || msg.includes("Quota exceeded");
}
