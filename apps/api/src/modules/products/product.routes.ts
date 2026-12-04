
import { Router } from "express";

import {
  createProductController,
  getProductsController,
  updateProductController,
  deleteProductController,
} from "./product.controller.js";

const router = Router();

router.post("/", createProductController);
router.get("/", getProductsController);
router.patch("/:id", updateProductController);
router.delete("/:id", deleteProductController);

export default router;
