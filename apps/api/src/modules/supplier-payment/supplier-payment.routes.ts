
import { Router } from "express";

import {
  createSupplierPaymentController,
  getSupplierPaymentHistoryController,
  getSupplierDuesController,
} from "./supplier-payment.controller.js";

const router = Router();

// Record supplier payment
router.post("/", createSupplierPaymentController);

// Get payment history
router.get("/", getSupplierPaymentHistoryController);

// Get supplier-wise outstanding dues
router.get("/dues", getSupplierDuesController);

export default router;
