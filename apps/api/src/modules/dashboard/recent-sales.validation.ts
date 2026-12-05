import { z } from "zod";

export const recentSalesQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),

  limit: z.coerce
    .number()
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(20, "Limit cannot exceed 20")
    .default(5),
});

export type RecentSalesQuery = z.infer<typeof recentSalesQuerySchema>;
