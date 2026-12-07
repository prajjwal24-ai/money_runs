import { Router } from "express";
import { lowStockController, stockAdjustmentController, stockInController, } from "./inventory.controller.js";
import { stockHistoryController } from "./inventory.controller.js";

const router = Router();

router.post("/stock-in", stockInController);
router.post("/stock-adjustment", stockAdjustmentController);
// Get stock history of a product
router.get("/stock-history", stockHistoryController);
// Get all low-stock products of a business
router.get("/low-stock", lowStockController);
export default router;
