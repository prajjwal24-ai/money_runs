
import { z } from "zod";

// Supported expense categories
const expenseCategories = [
  "rent",
  "electricity",
  "salary",
  "transport",
  "maintenance",
  "packaging",
  "other",
] as const;

// Supported payment methods
const paymentMethods = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
] as const;

// Validate expense creation
export const createExpenseSchema = z.object({
  category: z.enum(expenseCategories),

  amount: z.coerce.number().positive(),

  description: z.string().trim().max(500).optional(),
});

// Validate expense update
export const updateExpenseSchema = z
  .object({
    category: z.enum(expenseCategories).optional(),

    amount: z.coerce.number().positive().optional(),

    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

// Validate payment creation
export const createExpensePaymentSchema = z.object({
  amount: z.coerce.number().positive(),

  payment_method: z.enum(paymentMethods),

  reference_number: z.string().trim().max(100).optional(),

  notes: z.string().trim().max(500).optional(),
});

// Export inferred TypeScript types
export type CreateExpenseInput = z.infer<
  typeof createExpenseSchema
>;

export type UpdateExpenseInput = z.infer<
  typeof updateExpenseSchema
>;

export type CreateExpensePaymentInput = z.infer<
  typeof createExpensePaymentSchema
>;

