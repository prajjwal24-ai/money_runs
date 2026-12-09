
import type { Request, Response, NextFunction } from "express";
import { pool } from "../config/database.js";

// Verify that the logged-in user belongs to the requested business
export async function requireBusinessAccess(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user = res.locals.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Read business ID from query, body or route params
    const businessId =
      req.params.business_id ||
      req.body?.business_id ||
      req.query.business_id;

    if (typeof businessId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    // Check user membership in the requested business
    const result = await pool.query(
      `SELECT role
       FROM business_members
       WHERE business_id = $1
         AND user_id = $2`,
      [businessId, user.id]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this business",
      });
    }

    // Store authorized business context for controllers
    res.locals.businessId = businessId;
    res.locals.businessRole = result.rows[0].role;

    next();
  } catch (error) {
    console.error("Business authorization error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify business access",
    });
  }
}
