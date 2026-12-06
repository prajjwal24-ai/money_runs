import { z } from "zod";

const packageSizeSchema = z.number()
  .finite()
  .positive()
  .refine(
    (value) => Number(value.toFixed(3)) === value,
    "Maximum 3 decimal places allowed"
  );

export const createPackageSchema = z.object({
  product_id: z.string().uuid("Invalid product ID"),
  package_name: z.string().trim().min(1).max(100),
  package_size: packageSizeSchema,
  selling_price: z.number().finite().min(0),
});

export const updatePackageSchema = z.object({
  package_name: z.string().trim().min(1).max(100).optional(),
  package_size: packageSizeSchema.optional(),
  selling_price: z.number().finite().min(0).optional(),
  is_active: z.boolean().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export const packageIdSchema = z.object({
  id: z.string().uuid("Invalid package ID"),
});

export const productPackagesQuerySchema = z.object({
  product_id: z.string().uuid("Invalid product ID"),
});

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
