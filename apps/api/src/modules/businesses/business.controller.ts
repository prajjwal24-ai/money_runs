
import type { Request, Response } from "express";

import {
  createBusinessSchema,
  updateBusinessSchema,
} from "./business.validation.js";

import {
  createBusiness,
  getBusinesses,
  updateBusiness,
  deleteBusiness,
} from "./business.service.js";

// Get business ID from route params
function getBusinessId(req: Request): string | null {
  const id = req.params.id;
  return typeof id === "string" ? id : null;
}

// Create business
export async function createBusinessController(
  req: Request,
  res: Response
) {
  try {
    const validation = createBusinessSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business data",
        errors: validation.error.issues,
      });
    }

    const user = res.locals.user;

    const business = await createBusiness(
      validation.data,
      user.id
    );

    return res.status(201).json({
      success: true,
      message: "Business created successfully",
      data: business,
    });
  } catch (error) {
    console.error("Create business error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create business",
    });
  }
}

// Get only businesses of logged-in user
export async function getBusinessesController(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user;

    const businesses = await getBusinesses(user.id);

    return res.status(200).json({
      success: true,
      count: businesses.length,
      data: businesses,
    });
  } catch (error) {
    console.error("Get businesses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch businesses",
    });
  }
}

// Update business
export async function updateBusinessController(
  req: Request,
  res: Response
) {
  try {
    const validation = updateBusinessSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business data",
        errors: validation.error.issues,
      });
    }

    const businessId = getBusinessId(req);

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const user = res.locals.user;

    const business = await updateBusiness(
      businessId,
      user.id,
      validation.data
    );

    if (!business) {
      return res.status(403).json({
        success: false,
        message: "Business not found or you do not have update permission",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Business updated successfully",
      data: business,
    });
  } catch (error) {
    console.error("Update business error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update business",
    });
  }
}

// Delete business (owner only)
export async function deleteBusinessController(
  req: Request,
  res: Response
) {
  try {
    const businessId = getBusinessId(req);

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const user = res.locals.user;

    const business = await deleteBusiness(
      businessId,
      user.id
    );

    if (!business) {
      return res.status(403).json({
        success: false,
        message: "Business not found or owner permission required",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Business deleted successfully",
    });
  } catch (error) {
    console.error("Delete business error:", error);

    const dbError = error as { code?: string };

    if (dbError.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "Business cannot be deleted because related records exist",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete business",
    });
  }
}
