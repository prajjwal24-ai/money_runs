import type { Request, Response } from "express";

import {
  createSupplierPaymentSchema,
  supplierPaymentHistorySchema,
  supplierDuesQuerySchema,
} from "./supplier-payment.validation.js";
import {
  createSupplierPayment,
  getSupplierPaymentHistory,
  getSupplierDues,
} from "./supplier-payment.service.js";


// Create supplier payment
export const createSupplierPaymentController = async (
  req: Request,
  res: Response
) => {
  try {
    // Validate request body
    const validation = createSupplierPaymentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment details",
        errors: validation.error.flatten(),
      });
    }

    // Create payment
    const result = await createSupplierPayment(validation.data);

    return res.status(201).json({
      success: true,
      message: "Supplier payment recorded successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    if (message === "Purchase not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message === "Purchase is already fully paid" ||
      message === "Payment exceeds outstanding amount"
    ) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    console.error("Create supplier payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record supplier payment",
    });
  }
};


// Get supplier payment history
export const getSupplierPaymentHistoryController = async (
  req: Request,
  res: Response
) => {
  try {
    // Validate query parameters
    const validation = supplierPaymentHistorySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment history details",
        errors: validation.error.flatten(),
      });
    }

    // Fetch payment history
    const result = await getSupplierPaymentHistory(validation.data);

    return res.status(200).json({
      success: true,
      message: "Supplier payment history fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    if (message === "Purchase not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    console.error("Get supplier payment history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch supplier payment history",
    });
  }
};


export const getSupplierDuesController = async (
  req: Request,
  res: Response
) => {
  try {
    // Validate business ID
    const validation = supplierDuesQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
        errors: validation.error.flatten(),
      });
    }

    // Fetch supplier-wise outstanding dues
    const result = await getSupplierDues(validation.data);

    return res.status(200).json({
      success: true,
      message: "Supplier dues fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get supplier dues error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch supplier dues",
    });
  }
};
