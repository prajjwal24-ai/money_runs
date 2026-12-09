
import { Router } from "express";

import {
  createProductController,
  getProductsController,
  updateProductController,
  deleteProductController,
} from "./product.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all product routes
router.use(requireAuth, requireBusinessAccess);

router.post("/", createProductController);
router.get("/", getProductsController);
router.patch("/:id", updateProductController);
router.delete("/:id", deleteProductController);

export default router;
