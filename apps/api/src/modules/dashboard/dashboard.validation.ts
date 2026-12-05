import { z } from "zod";

export const dashboardQuerySchema = z.object({
  business_id: z.string().uuid("Invalid business ID"),
});

export type DashboardQuery = z.infer<
  typeof dashboardQuerySchema
>;
