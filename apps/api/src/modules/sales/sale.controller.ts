import type { Request, Response } from "express";

import {
  createSaleSchema,
  saleDetailsQuerySchema,
  saleIdParamSchema,
} from "./sale.validation.js";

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
      error.message.startsWith("Insufficient stock for") ||
      error.message ===
        "Customer not found, inactive, or does not belong to this business"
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
    // 1. Validate query parameters
    const validation = saleDetailsQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
        errors: validation.error.issues,
      });
    }

    // 2. Extract validated business ID
    const { business_id } = validation.data;

    // 3. Fetch sales from database
    const sales = await getSales(business_id);

    // 4. Return response
    return res.status(200).json({
      success: true,
      message: "Sales fetched successfully",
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
    // 1. Validate query parameters
    const queryValidation = saleDetailsQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
        errors: queryValidation.error.issues,
      });
    }

    // 2. Validate route parameters
    const paramValidation = saleIdParamSchema.safeParse(req.params);

    if (!paramValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale ID",
        errors: paramValidation.error.issues,
      });
    }

    // 3. Extract validated values
    const { business_id } = queryValidation.data;
    const { id } = paramValidation.data;

    // 4. Fetch sale details
    const sale = await getSaleById(id, business_id);

    // 5. Handle missing sale
    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    // 6. Return successful response
    return res.status(200).json({
      success: true,
      message: "Sale details fetched successfully",
      data: sale,
    });

  } catch (error) {
    console.error("Get sale details error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching sale details",
    });
  }
}