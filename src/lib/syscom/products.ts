import { syscomImageBase, syscomPriceMargin } from "./config";
import { syscomFetch, sleep } from "./http";
import type {
  SyscomCategory,
  SyscomCategoryDetail,
  SyscomProductListItem,
  SyscomProductSearchResponse,
} from "./types";

export function resolveSyscomImageUrl(raw: string | undefined | null): string {
  const v = raw?.trim();
  if (!v) return "/assets/icon-flash.png";
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  if (v.startsWith("//")) return `https:${v}`;
  return `${syscomImageBase()}${v.startsWith("/") ? v : `/${v}`}`;
}

export function syscomListPriceMxn(precios: SyscomProductListItem["precios"]): number {
  const pick =
    precios?.precio_especial ?? precios?.precio_descuento ?? precios?.precio_descuentos ?? precios?.precio_lista;
  const n = typeof pick === "number" ? pick : Number.parseFloat(String(pick ?? ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function syscomSalePriceMxn(precios: SyscomProductListItem["precios"], margin = syscomPriceMargin()): number {
  const base = syscomListPriceMxn(precios);
  return Math.max(1, Math.round(base * margin));
}

export function syscomProductDocId(productoId: string | number): string {
  return `syscom-${String(productoId).replace(/[^\w-]/g, "_")}`;
}

export type SyscomFirestoreProduct = {
  sku: string;
  name: string;
  description: string;
  priceMxn: number;
  imageSrc: string;
  sortOrder: number;
  active: boolean;
  source: "syscom";
  syscomProductId: string;
  syscomModelo: string | null;
  syscomMarca: string | null;
  syscomCategoryIds: string[];
  syscomLink: string | null;
  syscomPriceListMxn: number;
  stock: number;
  syncedAt: unknown;
};

export function mapSyscomToFirestoreFields(
  p: SyscomProductListItem,
  sortOrder: number,
  syncedAt: unknown,
): SyscomFirestoreProduct {
  const productoId = String(p.producto_id);
  const syscomCategoryIds = Array.isArray(p.categorías)
    ? p.categorías.map((c) => String(c.id)).filter(Boolean)
    : [];
  const listMxn = syscomListPriceMxn(p.precios);
  const image =
    p.img_portada?.trim() ||
    p.imagenes?.find((i) => i.url?.trim())?.url?.trim() ||
    "";

  return {
    sku: p.modelo?.trim() || productoId,
    name: p.titulo?.trim() || p.modelo?.trim() || `Producto ${productoId}`,
    description: p.descripcion?.trim() || p.titulo?.trim() || "",
    priceMxn: syscomSalePriceMxn(p.precios),
    imageSrc: resolveSyscomImageUrl(image),
    sortOrder,
    active: (p.total_existencia ?? 0) > 0 || listMxn > 0,
    source: "syscom",
    syscomProductId: productoId,
    syscomModelo: p.modelo?.trim() ?? null,
    syscomMarca: p.marca?.trim() ?? null,
    syscomCategoryIds,
    syscomLink: p.link?.trim() ?? null,
    syscomPriceListMxn: listMxn,
    stock: typeof p.total_existencia === "number" ? p.total_existencia : 0,
    syncedAt,
  };
}

export async function syscomListCategories(): Promise<SyscomCategory[]> {
  const data = await syscomFetch<SyscomCategory[]>("/categorias");
  return Array.isArray(data) ? data : [];
}

export async function syscomGetCategory(categoryId: string): Promise<SyscomCategoryDetail> {
  return syscomFetch<SyscomCategoryDetail>(`/categorias/${encodeURIComponent(categoryId)}`);
}

export async function syscomGetProduct(productoId: string): Promise<SyscomProductListItem> {
  return syscomFetch<SyscomProductListItem>(`/productos/${encodeURIComponent(productoId)}`);
}

export type SearchProductsParams = {
  categoria?: string;
  marca?: string;
  busqueda?: string;
  pagina?: number;
  orden?: string;
  stock?: boolean;
};

export async function syscomSearchProducts(params: SearchProductsParams): Promise<SyscomProductSearchResponse> {
  if (!params.categoria && !params.marca && !params.busqueda) {
    throw new Error("Syscom requiere categoria, marca o busqueda.");
  }

  const q = new URLSearchParams();
  if (params.categoria) q.set("categoria", params.categoria);
  if (params.marca) q.set("marca", params.marca);
  if (params.busqueda) q.set("busqueda", params.busqueda);
  if (params.pagina) q.set("pagina", String(params.pagina));
  if (params.orden) q.set("orden", params.orden);
  if (params.stock) q.set("stock", "1");

  return syscomFetch<SyscomProductSearchResponse>(`/productos?${q.toString()}`);
}

/** Recorre páginas respetando ~60 req/min (pausa entre páginas). */
export async function syscomCollectSearchResults(
  params: Omit<SearchProductsParams, "pagina">,
  maxPages: number,
): Promise<SyscomProductListItem[]> {
  const out: SyscomProductListItem[] = [];
  const seen = new Set<string>();

  for (let pagina = 1; pagina <= maxPages; pagina++) {
    const page = await syscomSearchProducts({ ...params, pagina });
    const list = page.productos ?? [];
    for (const p of list) {
      const id = String(p.producto_id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(p);
    }
    const totalPages = page.paginas ?? pagina;
    if (pagina >= totalPages || list.length === 0) break;
    await sleep(1100);
  }

  return out;
}
