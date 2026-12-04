import { Router } from "express";

import {
  createBusinessController,
  getBusinessesController,
  updateBusinessController,
  deleteBusinessController,
} from "./business.controller.js";

const router = Router();

router.post("/", createBusinessController);
router.get("/", getBusinessesController);
router.patch("/:id", updateBusinessController);
router.delete("/:id", deleteBusinessController);

export default router;
