import { readFile } from "node:fs/promises";
import path from "node:path";

import type { ShopProduct } from "./types";

const SNAPSHOT_PATH = path.join(process.cwd(), "src", "data", "shop-catalog.snapshot.json");

function parseSnapshot(raw: unknown): ShopProduct[] {
  if (!Array.isArray(raw)) return [];
  const out: ShopProduct[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const id = typeof r.id === "string" ? r.id : null;
    const name = typeof r.name === "string" ? r.name : null;
    const priceMxn = typeof r.priceMxn === "number" ? r.priceMxn : Number.NaN;
    if (!id || !name || !Number.isFinite(priceMxn)) continue;
    out.push({
      id,
      sku: typeof r.sku === "string" ? r.sku : id,
      name,
      description: typeof r.description === "string" ? r.description : "",
      priceMxn,
      imageSrc: typeof r.imageSrc === "string" ? r.imageSrc : "/assets/icon-flash.png",
      sortOrder: typeof r.sortOrder === "number" ? r.sortOrder : 999,
      active: r.active !== false,
      brand: typeof r.brand === "string" ? r.brand : undefined,
      stock: typeof r.stock === "number" ? r.stock : undefined,
      source: r.source === "syscom" ? "syscom" : undefined,
      syscomCategoryIds: Array.isArray(r.syscomCategoryIds)
        ? r.syscomCategoryIds.map(String).filter(Boolean)
        : undefined,
    });
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder);
}

/** JSON local generado con `npm run shop:export-snapshot` (0 lecturas Firestore). */
export async function listProductsFromSnapshotFile(): Promise<ShopProduct[]> {
  try {
    const text = await readFile(SNAPSHOT_PATH, "utf8");
    return parseSnapshot(JSON.parse(text) as unknown);
  } catch {
    return [];
  }
}

export function shopSnapshotPath(): string {
  return SNAPSHOT_PATH;
}
