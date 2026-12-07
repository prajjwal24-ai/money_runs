
import { z } from "zod";

// Quantity can have maximum 3 decimal places
const quantitySchema = z.number().finite().positive().refine(
  (value) => Number(value.toFixed(3)) === value,
  "Maximum 3 decimal places allowed"
);

// Purchase cost can have maximum 2 decimal places
const unitCostSchema = z.number().finite().min(0).refine(
  (value) => Number(value.toFixed(2)) === value,
  "Maximum 2 decimal places allowed"
);

// Validate each purchased product
const purchaseItemSchema = z.object({
  product_id: z.string().uuid("Invalid product ID"),
  quantity: quantitySchema,
  unit_cost: unitCostSchema,
}).strict();

// Validate complete purchase request
export const createPurchaseSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  supplier_id: z.string().uuid("Invalid supplier ID"),

  invoice_number: z.string().trim().min(1).max(50),

  purchase_date: z.string().datetime().optional(),

  items: z.array(purchaseItemSchema).min(1, "At least one product is required"),
}).strict().refine(
  (data) => {
    // Prevent duplicate products in one purchase
    const productIds = data.items.map((item) => item.product_id);
    return new Set(productIds).size === productIds.length;
  },
  "Duplicate products are not allowed"
);

// Validate business ID for fetching purchases
export const purchasesQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

// Validate purchase ID and business ID
export const purchaseDetailsQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

export const purchaseIdSchema = z.object({
  id: z.string().uuid("Invalid purchase ID"),
});

export type PurchaseDetailsQuery = z.infer<
  typeof purchaseDetailsQuerySchema
>;
export type PurchaseId = z.infer<typeof purchaseIdSchema>;
export type PurchasesQuery = z.infer<typeof purchasesQuerySchema>;
// Export TypeScript type
export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>;
