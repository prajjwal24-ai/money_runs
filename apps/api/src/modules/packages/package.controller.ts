
import type { Request, Response } from "express";

import {
  createPackageSchema,
  updatePackageSchema,
  packageIdSchema,
  productPackagesQuerySchema,
} from "./package.validation.js";

import {
  createPackage,
  getPackages,
  updatePackage,
  deactivatePackage,
} from "./package.service.js";

export async function createPackageController(
  req: Request,
  res: Response
) {
  const validation = createPackageSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid package data",
      errors: validation.error.flatten(),
    });
  }

  try {
    const result = await createPackage(validation.data);

    return res.status(201).json({
      success: true,
      message: "Package created successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create package",
    });
  }
}

export async function getPackagesController(
  req: Request,
  res: Response
) {
  const validation = productPackagesQuerySchema.safeParse(req.query);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID",
      errors: validation.error.flatten(),
    });
  }

  try {
    const result = await getPackages(validation.data.product_id);

    return res.status(200).json({
      success: true,
      count: result.length,
      data: result,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch packages",
    });
  }
}

export async function updatePackageController(
  req: Request,
  res: Response
) {
  const idValidation = packageIdSchema.safeParse(req.params);
  const bodyValidation = updatePackageSchema.safeParse(req.body);

  if (!idValidation.success || !bodyValidation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid package data",
      errors: {
        params: idValidation.success
          ? undefined
          : idValidation.error.flatten(),
        body: bodyValidation.success
          ? undefined
          : bodyValidation.error.flatten(),
      },
    });
  }

  try {
    const result = await updatePackage(
      idValidation.data.id,
      bodyValidation.data
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Package updated successfully",
      data: result,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to update package",
    });
  }
}

export async function deactivatePackageController(
  req: Request,
  res: Response
) {
  const validation = packageIdSchema.safeParse(req.params);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid package ID",
    });
  }

  try {
    const result = await deactivatePackage(validation.data.id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Package deactivated successfully",
      data: result,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to deactivate package",
    });
  }
}

