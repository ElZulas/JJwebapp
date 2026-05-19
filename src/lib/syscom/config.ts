const OAUTH_URL = "https://developers.syscom.mx/oauth/token";
const API_BASE_DEFAULT = "https://developers.syscom.mx/api/v1";

export function syscomOAuthUrl(): string {
  return OAUTH_URL;
}

export function syscomApiBase(): string {
  return (process.env.SYSCOM_API_BASE?.trim() || API_BASE_DEFAULT).replace(/\/$/, "");
}

export function isSyscomConfigured(): boolean {
  return Boolean(process.env.SYSCOM_CLIENT_ID?.trim() && process.env.SYSCOM_CLIENT_SECRET?.trim());
}

export function syscomPriceMargin(): number {
  const raw = process.env.SYSCOM_PRICE_MARGIN?.trim();
  const n = raw ? Number.parseFloat(raw) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function syscomImageBase(): string {
  return (process.env.SYSCOM_IMAGE_BASE?.trim() || "https://www.syscom.mx").replace(/\/$/, "");
}

export function syscomSyncSecret(): string | null {
  const s = process.env.SYSCOM_SYNC_SECRET?.trim();
  return s && s.length >= 16 ? s : null;
}

export type SyscomSyncQuery = {
  categoria?: string;
  marca?: string;
  busqueda?: string;
  maxPages: number;
  productIds: string[];
};

export function syscomSyncQueryFromEnv(): SyscomSyncQuery {
  const productIds = (process.env.SYSCOM_SYNC_PRODUCT_IDS?.trim() || "")
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const maxPagesRaw = Number.parseInt(process.env.SYSCOM_SYNC_MAX_PAGES?.trim() || "2", 10);

  return {
    categoria: process.env.SYSCOM_SYNC_CATEGORIA?.trim() || undefined,
    marca: process.env.SYSCOM_SYNC_MARCA?.trim() || undefined,
    busqueda: process.env.SYSCOM_SYNC_BUSQUEDA?.trim() || undefined,
    maxPages: Number.isFinite(maxPagesRaw) && maxPagesRaw > 0 ? Math.min(maxPagesRaw, 20) : 2,
    productIds,
  };
}

/** Al menos un filtro de catálogo o IDs explícitos. */
export function syscomSyncQueryIsValid(q: SyscomSyncQuery): boolean {
  if (q.productIds.length > 0) return true;
  return Boolean(q.categoria || q.marca || q.busqueda);
}
