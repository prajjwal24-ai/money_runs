import { Router } from "express";

import {
  createSupplierController,
  getSuppliersController,
  updateSupplierController,
  deleteSupplierController,
} from "./supplier.controller.js";

const router = Router();

// Create a supplier
router.post("/", createSupplierController);

// Get all suppliers of a business
router.get("/", getSuppliersController);

// Update supplier details
router.patch("/:id", updateSupplierController);

// Delete a supplier
router.delete("/:id", deleteSupplierController);

export default router;
