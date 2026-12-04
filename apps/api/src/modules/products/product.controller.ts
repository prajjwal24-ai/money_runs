
import type { Request, Response } from "express";
import {
  createProductSchema,
  updateProductSchema,
} from "./product.validation.js";

import {
  createProduct,
  getProducts,
  updateProduct,
  deleteProduct,
} from "./product.service.js";

function getProductId(req: Request): string | null {
  const id = req.params.id;

  return typeof id === "string" ? id : null;
}
export async function createProductController(req: Request, res: Response) {
  try {
    const validation = createProductSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid product data",
        errors: validation.error.issues,
      });
    }

    const product = await createProduct(validation.data);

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

export async function getProductsController(req: Request, res: Response) {
  try {
    const businessId = req.query.business_id;

    if (typeof businessId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    const products = await getProducts(businessId);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
}

export async function updateProductController(req: Request, res: Response) {
  try {
    const validation = updateProductSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid product data",
        errors: validation.error.issues,
      });
    }

    const businessId = req.query.business_id;

    if (typeof businessId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    const productId = getProductId(req);

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await updateProduct(
      productId,
      businessId,
      validation.data
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update product",
    });
  }
}

export async function deleteProductController(req: Request, res: Response) {
  try {
    const businessId = req.query.business_id;

    if (typeof businessId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Business ID is required",
      });
    }

    const productId = getProductId(req);

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await deleteProduct(productId, businessId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
    });
  }
}
