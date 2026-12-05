import type { Request, Response } from "express";
import { recentSalesQuerySchema } from "./recent-sales.validation.js";
import { getRecentSales } from "./recent-sales.service.js";

export async function getRecentSalesController(
  req: Request,
  res: Response
) {
  try {
    // Step 1: Validate query parameters
    const validation = recentSalesQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: validation.error.issues,
      });
    }

    // Step 2: Extract validated data
    const { business_id, limit } = validation.data;

    // Step 3: Fetch recent sales
    const sales = await getRecentSales(business_id, limit);

    return res.status(200).json({
      success: true,
      message: "Recent sales fetched successfully",
      count: sales.length,
      data: sales,
    });
  } catch (error) {
    console.error("Recent sales error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch recent sales",
    });
  }
}
