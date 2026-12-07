
import { z } from "zod";

const quantitySchema = z.number()
  .finite()
  .positive()
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    "Maximum 3 decimal places allowed"
  );
export const stockInSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  product_id: z.string().uuid("Invalid product ID"),

  quantity: quantitySchema,

  notes: z.string().trim().max(500).optional(),
}).strict();

export const stockAdjustmentSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  product_id: z.string().uuid("Invalid product ID"),

  quantity_change: z.number()
    .finite()
    .refine(
      (value) => value !== 0,
      "Quantity change cannot be zero"
    )
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      "Maximum 3 decimal places allowed"
    ),

  notes: z.string().trim().min(1).max(500),
}).strict();

export const stockHistoryQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
  product_id: z.string().uuid("Invalid product ID"),
});

// Validate business ID for low-stock products
export const lowStockQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

export type LowStockQuery = z.infer<typeof lowStockQuerySchema>;
export type StockHistoryQuery = z.infer<
  typeof stockHistoryQuerySchema
>;
export type StockAdjustmentInput = z.infer<
  typeof stockAdjustmentSchema
>;

export type StockInInput = z.infer<typeof stockInSchema>
