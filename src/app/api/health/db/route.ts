import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [products, orders] = await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
    ]);

    return NextResponse.json({ ok: true, products, orders });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        hint: "Corre `npm run prisma:migrate` y asegura `DATABASE_URL` en `.env`",
      },
      { status: 500 },
    );
  }
}
