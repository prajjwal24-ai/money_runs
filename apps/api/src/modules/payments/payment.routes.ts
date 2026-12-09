
import { Router } from "express";

import {
  createPaymentController,
} from "./payment.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireBusinessAccess } from "../../middleware/business.middleware.js";

const router = Router();

// Protect all payment routes
router.use(requireAuth, requireBusinessAccess);

router.post("/", createPaymentController);

export default router;
