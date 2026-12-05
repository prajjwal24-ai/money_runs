import { Router } from "express";

import {
  createPaymentController,
} from "./payment.controller.js";

const router = Router();

router.post("/", createPaymentController);

export default router;
