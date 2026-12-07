
import { Request, Response } from "express";

import {
  createSupplierSchema,
  updateSupplierSchema,
  suppliersQuerySchema,
} from "./supplier.validation.js";

import {
  createSupplier,
  getSuppliers,
  updateSupplier,
  deleteSupplier,
} from "./supplier.service.js";

// Create supplier
export async function createSupplierController(
  req: Request,
  res: Response
) {
  try {
    // Validate incoming supplier data
    const validation = createSupplierSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier data",
        errors: validation.error.issues,
      });
    }

    const supplier = await createSupplier(validation.data);

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      data: supplier,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create supplier",
    });
  }
}

// Get all suppliers
export async function getSuppliersController(
  req: Request,
  res: Response
) {
  try {
    // Validate business ID
    const validation = suppliersQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: validation.error.issues,
      });
    }

    const suppliers = await getSuppliers(validation.data);

    return res.status(200).json({
      success: true,
      message: "Suppliers fetched successfully",
      data: suppliers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch suppliers",
    });
  }
}

// Update supplier
export async function updateSupplierController(
  req: Request,
  res: Response
) {
  try {
    const validation = updateSupplierSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier data",
        errors: validation.error.issues,
      });
    }

    // Get supplier ID and business ID
    const id = String(req.params.id);
    const businessId = String(req.query.business_id);

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    const supplier = await updateSupplier(
      id,
      businessId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      data: supplier,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message === "Supplier not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update supplier",
    });
  }
}

// Delete supplier
export async function deleteSupplierController(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const businessId = String(req.query.business_id);

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    await deleteSupplier(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Supplier deleted successfully",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message === "Supplier not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    // Supplier may already be linked to a purchase
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23503"
    ) {
      return res.status(409).json({
        success: false,
        message: "Supplier cannot be deleted because purchases exist",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete supplier",
    });
  }
}

