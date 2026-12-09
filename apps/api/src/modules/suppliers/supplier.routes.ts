
import { Router } from "express";

import {
  createSupplierController,
  getSuppliersController,
  updateSupplierController,
  deleteSupplierController,
} from "./supplier.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all supplier routes
router.use(requireAuth, requireBusinessAccess);

// Create a supplier
router.post("/", createSupplierController);

// Get all suppliers of a business
router.get("/", getSuppliersController);

// Update supplier details
router.patch("/:id", updateSupplierController);

// Delete a supplier
router.delete("/:id", deleteSupplierController);

export default router;
