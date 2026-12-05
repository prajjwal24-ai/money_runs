import type { Request, Response } from "express";
import { dashboardQuerySchema } from "./dashboard.validation.js";
import { getDashboardSummary } from "./dashboard.service.js";

export async function getDashboardSummaryController(
  req: Request,
  res: Response
) {
  try {
    // Step 1: Validate query parameters
    const validation = dashboardQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
        errors: validation.error.issues,
      });
    }

    // Step 2: Extract validated business ID
    const { business_id } = validation.data;

    // Step 3: Fetch dashboard data
    const summary = await getDashboardSummary(business_id);

    return res.status(200).json({
      success: true,
      message: "Dashboard summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard summary",
    });
  }
}