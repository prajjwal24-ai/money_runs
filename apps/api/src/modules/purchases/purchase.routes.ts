import { Router } from "express";

import {
  createPurchaseController,
  getPurchasesController,
  getPurchaseByIdController,
} from "./purchase.controller.js";

const router = Router();

// Create a new purchase
router.post("/", createPurchaseController);

// Get all purchases of a business
router.get("/", getPurchasesController);

// Get complete details of a purchase
router.get("/:id", getPurchaseByIdController);

export default router;
