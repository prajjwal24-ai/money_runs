
import type { Request, Response } from "express";

import {
  createExpenseSchema,
  updateExpenseSchema,
  createExpensePaymentSchema,
} from "./expense.validation.js";

import {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  cancelExpense,
  createExpensePayment,
} from "./expense.service.js";

// Safely get expense ID from route parameters
function getParamId(req: Request): string | null {
  const id = req.params.id;
  return typeof id === "string" ? id : null;
}

// Safely get business ID from query parameters
function getBusinessId(req: Request): string | null {
  const businessId = req.query.business_id;

  return typeof businessId === "string" && businessId
    ? businessId
    : null;
}

// Create expense
export async function createExpenseController(
  req: Request,
  res: Response
) {
  const parsed = createExpenseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense data",
      errors: parsed.error.issues,
    });
  }

  const businessId = getBusinessId(req);

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  try {
    const expense = await createExpense(parsed.data, businessId);

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    console.error("Create expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create expense",
    });
  }
}

// Get all expenses
export async function getExpensesController(
  req: Request,
  res: Response
) {
  const businessId = getBusinessId(req);

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  try {
    const expenses = await getExpenses(businessId);

    return res.status(200).json({
      success: true,
      message: "Expenses fetched successfully",
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    console.error("Get expenses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch expenses",
    });
  }
}

// Get expense by ID
export async function getExpenseByIdController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);
  const businessId = getBusinessId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense ID",
    });
  }

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  try {
    const expense = await getExpenseById(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Expense fetched successfully",
      data: expense,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Expense not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Get expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch expense",
    });
  }
}

// Update expense
export async function updateExpenseController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);
  const businessId = getBusinessId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense ID",
    });
  }

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  const parsed = updateExpenseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense data",
      errors: parsed.error.issues,
    });
  }

  try {
    const expense = await updateExpense(
      id,
      businessId,
      parsed.data
    );

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("Expense not found")
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update expense",
    });
  }
}

// Cancel expense
export async function cancelExpenseController(
  req: Request,
  res: Response
) {
  const id = getParamId(req);
  const businessId = getBusinessId(req);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense ID",
    });
  }

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  try {
    const expense = await cancelExpense(id, businessId);

    return res.status(200).json({
      success: true,
      message: "Expense cancelled successfully",
      data: expense,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Expense not found or already cancelled"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Cancel expense error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel expense",
    });
  }
}

// Record expense payment
export async function createExpensePaymentController(
  req: Request,
  res: Response
) {
  const expenseId = getParamId(req);
  const businessId = getBusinessId(req);

  if (!expenseId) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense ID",
    });
  }

  if (!businessId) {
    return res.status(400).json({
      success: false,
      message: "business_id is required",
    });
  }

  const parsed = createExpensePaymentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid expense payment data",
      errors: parsed.error.issues,
    });
  }

  try {
    const payment = await createExpensePayment(
      expenseId,
      businessId,
      parsed.data
    );

    return res.status(201).json({
      success: true,
      message: "Expense payment recorded successfully",
      data: payment,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Expense not found or inactive"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error instanceof Error &&
      error.message === "Payment exceeds the remaining expense amount"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create expense payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record expense payment",
    });
  }
}