
import type { Request, Response } from "express";
import { z } from "zod";

import { createSaleSchema } from "./sale.validation.js";
import { createSale } from "./sale.service.js";

export async function createSaleController(
  req: Request,
  res: Response
) {
  try {
    const validation = createSaleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale data",
        errors: validation.error.issues,
      });
    }

    const sale = await createSale(validation.data);

    return res.status(201).json({
      success: true,
      message: "Sale created successfully",
      data: sale,
    });
  } catch (error) {
    console.error("Create sale error:", error);

    if (error instanceof Error) {
      if (
        error.message === "One or more products were not found" ||
        error.message.startsWith("Insufficient stock for")
      ) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create sale",
    });
  }
}
