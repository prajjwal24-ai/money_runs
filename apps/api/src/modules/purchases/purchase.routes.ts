
import { Router } from "express";

import {
  createPurchaseController,
  getPurchasesController,
  getPurchaseByIdController,
} from "./purchase.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all purchase routes
router.use(requireAuth, requireBusinessAccess);

// Create a new purchase
router.post("/", createPurchaseController);

// Get all purchases of a business
router.get("/", getPurchasesController);

// Get complete details of a purchase
router.get("/:id", getPurchaseByIdController);

export default router;
