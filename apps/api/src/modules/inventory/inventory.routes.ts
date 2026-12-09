
import { Router } from "express";

import {
  lowStockController,
  stockAdjustmentController,
  stockInController,
  stockHistoryController,
} from "./inventory.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all inventory routes
router.use(requireAuth, requireBusinessAccess);

router.post("/stock-in", stockInController);

router.post("/stock-adjustment", stockAdjustmentController);

// Get stock history of a product
router.get("/stock-history", stockHistoryController);

// Get all low-stock products of a business
router.get("/low-stock", lowStockController);

export default router;
