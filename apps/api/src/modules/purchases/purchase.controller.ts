
import { Request, Response } from "express";
import { createPurchaseSchema } from "./purchase.validation.js";
import { createPurchase } from "./purchase.service.js";
import { purchasesQuerySchema } from "./purchase.validation.js";
import { getPurchases } from "./purchase.service.js";
import {
  purchaseDetailsQuerySchema,
  purchaseIdSchema,
} from "./purchase.validation.js";

import { getPurchaseById } from "./purchase.service.js";
// Create a new purchase invoice
export async function createPurchaseController(
  req: Request,
  res: Response
) {
  try {
    // Validate purchase request
    const validation = createPurchaseSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase data",
        errors: validation.error.issues,
      });
    }

    // Save purchase and update stock
    const purchase = await createPurchase(validation.data);

    return res.status(201).json({
      success: true,
      message: "Purchase created successfully",
      data: purchase,
    });
  } catch (error) {
    const dbError = error as { code?: string };
    const message = error instanceof Error ? error.message : "";

    // Supplier or product does not belong to this business
    if (
      message === "Supplier not found" ||
      message.startsWith("Product not found")
    ) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    // Prevent duplicate invoice numbers
    if (dbError.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Purchase invoice number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create purchase",
    });
  }
}


 // Get all purchases of a business
export async function getPurchasesController(
  req: Request,
  res: Response
) {
  try {
    // Validate business ID from query parameters
    const validation = purchasesQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: validation.error.issues,
      });
    }

    // Fetch purchase history
    const purchases = await getPurchases(validation.data);

    return res.status(200).json({
      success: true,
      message: "Purchases fetched successfully",
      data: purchases,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch purchases",
    });
  }
}


 // Get complete details of one purchase
export async function getPurchaseByIdController(
  req: Request,
  res: Response
) {
  try {
    // Validate purchase ID from URL
    const idValidation = purchaseIdSchema.safeParse({
      id: req.params.id,
    });

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase ID",
        errors: idValidation.error.issues,
      });
    }

    // Validate business ID from query
    const queryValidation = purchaseDetailsQuerySchema.safeParse(
      req.query
    );

    if (!queryValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: queryValidation.error.issues,
      });
    }

    // Fetch purchase and its items
    const purchase = await getPurchaseById(
      idValidation.data,
      queryValidation.data
    );

    return res.status(200).json({
      success: true,
      message: "Purchase details fetched successfully",
      data: purchase,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message === "Purchase not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch purchase details",
    });
  }
}
