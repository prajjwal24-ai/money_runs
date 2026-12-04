
import { z } from "zod";

export const createProductSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().max(100).optional(),
  selling_price: z.number().min(0),
  purchase_price: z.number().min(0),
  stock_quantity: z.number().int().min(0),
  low_stock_threshold: z.number().int().min(0).default(5),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  sku: z.string().trim().max(100).nullable().optional(),
  selling_price: z.number().min(0).optional(),
  purchase_price: z.number().min(0).optional(),
  stock_quantity: z.number().int().min(0).optional(),
  low_stock_threshold: z.number().int().min(0).optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
