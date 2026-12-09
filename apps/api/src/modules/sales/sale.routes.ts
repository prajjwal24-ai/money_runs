
import { Router } from "express";

import {
  createSaleController,
  getSalesController,
  getSaleByIdController,
} from "./sale.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();
// Protect all sales routes
router.use(requireAuth, requireBusinessAccess);

router.post("/", createSaleController);
router.get("/", getSalesController);
router.get("/:id", getSaleByIdController);

export default router;
