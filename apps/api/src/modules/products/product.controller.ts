
import type { Request, Response } from "express";
import { createProductSchema } from "./product.validation.js";
import { createProduct } from "./product.service.js";

export async function createProductController(
  req: Request,
  res: Response
) {
  try {
    // 1. Validate incoming request
    const validation = createProductSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid product data",
        errors: validation.error.issues,
      });
    }

    // 2. Call service to insert product
    const product = await createProduct(validation.data);

    // 3. Send successful response
    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });

  } catch (error) {
    console.error("Create product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create product",
    });
  }
}

