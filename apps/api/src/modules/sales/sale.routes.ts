
import { Router } from "express";
import { createSaleController } from "./sale.controller.js";

const router = Router();

router.post("/", createSaleController);

export default router;
