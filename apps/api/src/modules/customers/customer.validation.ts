
import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .max(15, "Phone number cannot exceed 15 characters")
  .optional();

export const createCustomerSchema = z
  .object({
    business_id: z.string().uuid(),
    name: z.string().trim().min(1).max(150),
    phone: phoneSchema,
    email: z.string().trim().email().max(255).optional(),
    address: z.string().trim().max(1000).optional(),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    business_id: z.string().uuid(),
    name: z.string().trim().min(1).max(150).optional(),
    phone: phoneSchema,
    email: z.string().trim().email().max(255).optional(),
    address: z.string().trim().max(1000).optional(),
  })
  .strict();

export const customerQuerySchema = z
  .object({
    business_id: z.string().uuid(),
    search: z.string().trim().max(150).optional(),
  })
  .strict();

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CustomerQuery = z.infer<typeof customerQuerySchema>;
