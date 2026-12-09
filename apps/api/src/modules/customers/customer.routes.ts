
import { Router } from "express";

import {
  createCustomerController,
  getCustomersController,
  getCustomerByIdController,
  updateCustomerController,
  deactivateCustomerController,
  getCustomerSalesHistoryController,
  getCustomerOutstandingDuesController,
} from "./customer.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all customer routes
router.use(requireAuth, requireBusinessAccess);

// Create customer
router.post("/", createCustomerController);

// Get all customers with optional search
router.get("/", getCustomersController);

// Get customer outstanding dues
router.get(
  "/outstanding-dues",
  getCustomerOutstandingDuesController
);

// Get customer sales history
router.get("/:id/sales", getCustomerSalesHistoryController);

// Get customer details
router.get("/:id", getCustomerByIdController);

// Update customer
router.patch("/:id", updateCustomerController);

// Deactivate customer
router.patch("/:id/deactivate", deactivateCustomerController);

export default router;

