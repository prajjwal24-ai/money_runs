import { z } from "zod";

// Validate payment amount (maximum 2 decimal places)
const paymentAmountSchema = z.number().finite().positive().refine(
  (value) => Number(value.toFixed(2)) === value,
  "Maximum 2 decimal places allowed"
);

// Validate payment method
const paymentMethodSchema = z.enum([
  "cash",
  "upi",
  "card",
  "bank_transfer",
]);

// Validate supplier payment request
export const createSupplierPaymentSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  purchase_id: z.string().uuid("Invalid purchase ID"),

  amount: paymentAmountSchema,

  payment_method: paymentMethodSchema,

  payment_date: z.string().datetime().optional(),

  reference_number: z.string().trim().max(100).optional(),

  notes: z.string().trim().max(500).optional(),
}).strict();

// Validate supplier payment history request
export const supplierPaymentHistorySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
  purchase_id: z.string().uuid("Invalid purchase ID"),
}).strict();



// Validate supplier dues request kux due ho gya ho axa poroa pay nhi kiy aho shopkeepr ne trader ko 

export const supplierDuesQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
}).strict();

// Export TypeScript type
export type SupplierDuesQuery = z.infer<
  typeof supplierDuesQuerySchema
>;

export type SupplierPaymentHistoryInput = z.infer<
  typeof supplierPaymentHistorySchema
>;
// Export TypeScript type
export type CreateSupplierPaymentInput = z.infer<
  typeof createSupplierPaymentSchema
>;
