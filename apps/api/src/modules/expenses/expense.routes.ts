import { Router } from "express";

import {
  createExpenseController,
  getExpensesController,
  getExpenseByIdController,
  updateExpenseController,
  cancelExpenseController,
  createExpensePaymentController,
} from "./expense.controller.js";

const router = Router();

// Create a new expense
router.post("/", createExpenseController);

// Get all expenses of a business
router.get("/", getExpensesController);

// Record payment against an expense
router.post("/:id/payments", createExpensePaymentController);

// Get expense details by ID
router.get("/:id", getExpenseByIdController);

// Update expense details
router.patch("/:id", updateExpenseController);

// Cancel expense
router.patch("/:id/cancel", cancelExpenseController);

export default router;
