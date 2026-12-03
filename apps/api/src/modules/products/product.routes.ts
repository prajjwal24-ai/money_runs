
import { Router } from "express";
import { createProductController } from "./product.controller.js";

const router = Router();

// POST /api/products
router.post("/", createProductController);

export default router;
