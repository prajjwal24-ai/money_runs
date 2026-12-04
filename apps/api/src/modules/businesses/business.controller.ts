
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

function getBusinessId(req: Request): string | null {
  const id = req.params.id;

  return typeof id === "string" ? id : null;
}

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

    const business = await createBusiness(validation.data);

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

export async function getBusinessesController(
  req: Request,
  res: Response
) {
  try {
    const businesses = await getBusinesses();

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

    const business = await updateBusiness(
      businessId,
      validation.data
    );

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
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

    const business = await deleteBusiness(businessId);

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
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
