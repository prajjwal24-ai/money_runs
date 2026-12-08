import { Router } from "express";

import {
  createCustomerController,
  getCustomersController,
  getCustomerByIdController,
  updateCustomerController,
  deactivateCustomerController,
} from "./customer.controller.js";

const router = Router();

// Create customer
router.post("/", createCustomerController);

// Get all customers with optional search
router.get("/", getCustomersController);

// Get customer details
router.get("/:id", getCustomerByIdController);

// Update customer
router.patch("/:id", updateCustomerController);

// Deactivate customer
router.patch("/:id/deactivate", deactivateCustomerController);

export default router;

