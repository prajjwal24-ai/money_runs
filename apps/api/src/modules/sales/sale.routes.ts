import { Router } from "express";

import {
  createSaleController,
  getSalesController,
  getSaleByIdController,
} from "./sale.controller.js";

const router = Router();

router.post("/", createSaleController);
router.get("/", getSalesController);
router.get("/:id", getSaleByIdController);

export default router;
