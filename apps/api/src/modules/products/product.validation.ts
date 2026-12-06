
import { z } from "zod";

const stockQuantitySchema = z.number()
  .finite()
  .min(0)
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    "Maximum 3 decimal places allowed"
  );

export const createProductSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().max(100).optional(),
  selling_price: z.number().finite().min(0),
  purchase_price: z.number().finite().min(0),
  stock_quantity: stockQuantitySchema,
  low_stock_threshold: stockQuantitySchema.default(5),
  stock_unit: z.enum(["kg", "litre", "piece"]).default("piece"),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  sku: z.string().trim().max(100).nullable().optional(),
  selling_price: z.number().finite().min(0).optional(),
  purchase_price: z.number().finite().min(0).optional(),
  stock_quantity: stockQuantitySchema.optional(),
  low_stock_threshold: stockQuantitySchema.optional(),
  stock_unit: z.enum(["kg", "litre", "piece"]).optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
