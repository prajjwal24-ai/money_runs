
import { z } from "zod";

export const createPaymentSchema = z.object({
  sale_id: z.string().uuid("Invalid sale ID"),

  amount: z.number()
    .positive("Payment amount must be greater than zero")
    .refine(
      (value) => Number.isFinite(value) &&
        Number.isInteger(value * 100),
      "Amount can have at most 2 decimal places"
    ),

  payment_method: z.enum([
    "cash",
    "upi",
    "card",
    "bank_transfer",
  ]),

  reference_number: z.string().trim().max(100).optional(),
  notes: z.string().trim().optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
