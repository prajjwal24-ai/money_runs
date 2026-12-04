
import { z } from "zod";

export const createBusinessSchema = z.object({
  name: z.string().trim().min(1).max(150),
  business_type: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(15).optional(),
  email: z.string().trim().email().max(255).optional(),
  address: z.string().trim().optional(),
});

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  business_type: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(15).nullable().optional(),
  email: z.string().trim().email().max(255).nullable().optional(),
  address: z.string().trim().nullable().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
