import { z } from "zod";

export const createSaleSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  items: z.array(
    z.object({
      product_id: z.string().uuid("Invalid product ID"),
      quantity: z.number().int().positive(),
    })
  ).min(1, "At least one product is required")
    .refine(
      (items) =>
        new Set(items.map((item) => item.product_id)).size === items.length,
      { message: "Duplicate products are not allowed" }
    ),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
