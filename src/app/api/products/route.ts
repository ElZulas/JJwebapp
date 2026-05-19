import { NextResponse } from "next/server";

import { loadShopProducts } from "@/lib/shop/load-products";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { products, quotaExceeded } = await loadShopProducts();
    return NextResponse.json({ ok: true, products, quotaExceeded: quotaExceeded === true });
  } catch (e) {
    console.error("[api/products]", e);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
