import { Router } from "express";

import {
  createPackageController,
  getPackagesController,
  updatePackageController,
  deactivatePackageController,
} from "./package.controller.js";

const router = Router();

router.post("/", createPackageController);
router.get("/", getPackagesController);
router.patch("/:id", updatePackageController);
router.delete("/:id", deactivatePackageController);

export default router;
