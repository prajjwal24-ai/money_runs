
import { Router } from "express";

import {
  getDailyReportController,
  getMonthlyReportController,
  getYearlyReportController,
  getOutstandingReportController,
  getCashFlowReportController,
  getProfitLossReportController,
} from "./report.controller.js";

const router = Router();

router.get("/daily", getDailyReportController);
router.get("/monthly", getMonthlyReportController);
router.get("/yearly", getYearlyReportController);
router.get("/outstanding", getOutstandingReportController);
router.get("/cash-flow", getCashFlowReportController);
router.get("/profit-loss", getProfitLossReportController);

export default router;

