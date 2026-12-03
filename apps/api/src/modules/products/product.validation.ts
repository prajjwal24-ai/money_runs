
import { z } from "zod";

export const createProductSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  name: z.string()
    .trim()
    .min(1, "Product name is required")
    .max(150),

  sku: z.string().trim().max(100).optional(),

  selling_price: z.number().min(0),

  purchase_price: z.number().min(0),

  stock_quantity: z.number().int().min(0),

  low_stock_threshold: z.number().int().min(0).default(5),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
