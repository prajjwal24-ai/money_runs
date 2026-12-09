
import { Router } from "express";

import {
  createExpenseController,
  getExpensesController,
  getExpenseByIdController,
  updateExpenseController,
  cancelExpenseController,
  createExpensePaymentController,
} from "./expense.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all expense routes
router.use(requireAuth, requireBusinessAccess);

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
