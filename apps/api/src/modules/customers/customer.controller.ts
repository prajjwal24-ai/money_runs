import type { Request, Response } from "express";
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerQuerySchema,
} from "./customer.validation.js";

import {
  createCustomer,
  getCustomers,
  getCustomerById,
  getCustomerOutstandingDues,
  updateCustomer,
  deactivateCustomer,
  getCustomerSalesHistory,
} from "./customer.service.js";

// Safely get customer ID from route parameters
function getParamId(req: Request): string | null {
  const id = req.params.id;
  return typeof id === "string" ? id : null;
}

// Create customer
export async function createCustomerController(
  req: Request,
  res: Response
) {
  const parsed = createCustomerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer data",
      errors: parsed.error.issues,
    });
  }

  try {
    const customer = await createCustomer(parsed.data);

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Create customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create customer",
    });
  }
}

// Get all customers
export async function getCustomersController(
  req: Request,
  res: Response
) {
  const parsed = customerQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const customers = await getCustomers(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Customers fetched successfully",
      data: customers,
    });
  } catch (error) {
    console.error("Get customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
}

// Get customer by ID
export async function getCustomerByIdController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }

  try {
    const businessId = req.query.business_id as string;

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "business_id is required",
      });
    }

    const customer = await getCustomerById(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Customer fetched successfully",
      data: customer,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Customer not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Get customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer",
    });
  }
}

// Update customer
export async function updateCustomerController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }

  const parsed = updateCustomerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer data",
      errors: parsed.error.issues,
    });
  }

  try {
    const customer = await updateCustomer(
      id,
      parsed.data.business_id,
      parsed.data
    );

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Customer not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer",
    });
  }
}

// Deactivate customer
export async function deactivateCustomerController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }

  try {
    const businessId = req.query.business_id as string;

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "business_id is required",
      });
    }

    const customer = await deactivateCustomer(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Customer deactivated successfully",
      data: customer,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "Customer not found" ||
        error.message === "Customer not found or already inactive")
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Deactivate customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate customer",
    });
  }
}


export async function getCustomerSalesHistoryController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID",
    });
  }

  try {
    const businessId = req.query.business_id as string;

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "business_id is required",
      });
    }

    const history = await getCustomerSalesHistory(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Customer sales history fetched successfully",
      data: history,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Customer not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Customer sales history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer sales history",
    });
  }
}

export async function getCustomerOutstandingDuesController(
  req: Request,
  res: Response
) {
  try {
    const businessId = req.query.business_id;

    if (
      typeof businessId !== "string" ||
      !businessId
    ) {
      return res.status(400).json({
        success: false,
        message: "business_id is required",
      });
    }

    const dues = await getCustomerOutstandingDues(businessId);

    return res.status(200).json({
      success: true,
      message: "Customer outstanding dues fetched successfully",
      count: dues.length,
      data: dues,
    });
  } catch (error) {
    console.error("Customer outstanding dues error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer outstanding dues",
    });
  }
}
