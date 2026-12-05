import { Router } from "express";
import { getRecentSalesController } from "./recent-sales.controller.js";

const router = Router();

router.get("/", getRecentSalesController);

export default router;