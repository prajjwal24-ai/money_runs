import { z } from "zod";

export const createSaleSchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  customer_id: z.string()
    .uuid("Invalid customer ID")
    .nullable()
    .optional(),

  items: z.array(
    z.object({
      product_id: z.string().uuid("Invalid product ID"),
      package_id: z.string().uuid("Invalid package ID").optional(),

      quantity: z.number()
        .positive()
        .finite()
        .refine(
          (value) => Number(value.toFixed(3)) === value,
          "Quantity can have at most 3 decimal places"
        ),
    })
  )
  .min(1, "At least one product is required")
  .refine(
    (items) => {
      const keys = items.map(
        (item) => `${item.product_id}:${item.package_id ?? "loose"}`
      );

      return new Set(keys).size === keys.length;
    },
    { message: "Duplicate product/package combinations are not allowed" }
  ),
});

export const saleDetailsQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

export const saleIdParamSchema = z.object({
  id: z.string().uuid("Invalid sale ID"),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type SaleDetailsQuery = z.infer<typeof saleDetailsQuerySchema>;
export type SaleIdParam = z.infer<typeof saleIdParamSchema>;
