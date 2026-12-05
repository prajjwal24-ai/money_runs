
import type { Request, Response } from "express";
import { z } from "zod";

import { createSaleSchema } from "./sale.validation.js";
import {
  createSale,
  getSales,
  getSaleById,
} from "./sale.service.js";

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


export async function getSalesController(
  req: Request,
  res: Response
) {
  try {
    const businessId = req.query.business_id;

    if (typeof businessId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    const sales = await getSales(businessId);

    return res.status(200).json({
      success: true,
      count: sales.length,
      data: sales,
    });
  } catch (error) {
    console.error("Get sales error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch sales",
    });
  }
}

export async function getSaleByIdController(
  req: Request,
  res: Response
) {
  try {
    const businessId = req.query.business_id;
    const saleId = req.params.id;

    if (typeof businessId !== "string" ||
        typeof saleId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid business ID and sale ID are required",
      });
    }

    const sale = await getSaleById(saleId, businessId);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: sale,
    });
  } catch (error) {
    console.error("Get sale error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch sale",
    });
  }
}
