
import { z } from "zod";

// Validate supplier details while creating
export const createSupplierSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  name: z.string().trim().min(1, "Supplier name is required").max(150),

  phone: z.string().trim().max(15).optional(),

  email: z.string().trim().email("Invalid email").max(255).optional(),

  address: z.string().trim().optional(),
}).strict();

// Validate fields while updating a supplier
export const updateSupplierSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  phone: z.string().trim().max(15).optional(),
  email: z.string().trim().email().max(255).optional(),
  address: z.string().trim().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

// Validate business ID while fetching suppliers
export const suppliersQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

// Export TypeScript types

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type SuppliersQuery = z.infer<typeof suppliersQuerySchema>;

