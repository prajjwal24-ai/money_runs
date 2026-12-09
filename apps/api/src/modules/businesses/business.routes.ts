
import { Router } from "express";

import {
  createBusinessController,
  getBusinessesController,
  updateBusinessController,
  deleteBusinessController,
} from "./business.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";

const router = Router();

// All business operations require login
router.use(requireAuth);

router.post("/", createBusinessController);
router.get("/", getBusinessesController);
router.patch("/:id", updateBusinessController);
router.delete("/:id", deleteBusinessController);

export default router;
