import { z } from "zod";

export const createOrderBodySchema = z.object({
  lines: z
    .array(
      z.object({
        productId: z.string().min(1).max(200),
        qty: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(50),
  customerEmail: z.string().email().max(320).optional().nullable(),
});

export type CreateOrderBodyInput = z.infer<typeof createOrderBodySchema>;
