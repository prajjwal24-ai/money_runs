import type { Request, Response } from "express";
import { stockInSchema } from "./inventory.validation.js";
import { stockIn } from "./inventory.service.js";
import { stockAdjustmentSchema } from "./inventory.validation.js";
import { stockAdjustment } from "./inventory.service.js";
import { stockHistoryQuerySchema } from "./inventory.validation.js";
import { getStockHistory } from "./inventory.service.js";
import { lowStockQuerySchema } from "./inventory.validation.js";
import { getLowStockProducts } from "./inventory.service.js";

export async function stockInController(
  req: Request,
  res: Response
) {
  try {
    // 1. Validate request body.
    const validation = stockInSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid stock-in data",
        errors: validation.error.flatten(),
      });
    }

    // 2. Call service.
    const result = await stockIn(validation.data);

    // 3. Send response.
    return res.status(201).json({
      success: true,
      message: "Stock added successfully",
      data: result,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Product not found"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Stock-in error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add stock",
    });
  }
}



export async function stockAdjustmentController(
  req: Request,
  res: Response
) {
  try {
    const validation = stockAdjustmentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid stock adjustment data",
        errors: validation.error.flatten(),
      });
    }

    const result = await stockAdjustment(validation.data);

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Product not found") {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }

      if (error.message === "Insufficient stock for adjustment") {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    console.error("Stock adjustment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to adjust stock",
    });
  }
}

// Get stock history of a specific product
export async function stockHistoryController(
  req: Request,
  res: Response
) {
  try {
    // Validate query parameters
    const validation = stockHistoryQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: validation.error.issues,
      });
    }

    // Fetch stock history from database
    const movements = await getStockHistory(validation.data);

    return res.status(200).json({
      success: true,
      message: "Stock history fetched successfully",
      data: movements,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    // Return 404 if product does not exist
    if (message === "Product not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch stock history",
    });
  }
}

// Get all low-stock products of a business
export async function lowStockController(req: Request, res: Response) {
  try {
    // Validate business ID from query parameters
    const validation = lowStockQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: validation.error.issues,
      });
    }

    // Fetch products that need restocking
    const products = await getLowStockProducts(validation.data);

    return res.status(200).json({
      success: true,
      message: "Low-stock products fetched successfully",
      data: products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch low-stock products",
    });
  }
}