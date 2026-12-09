
import type { Request, Response } from "express";

import {
  dailyReportQuerySchema,
  monthlyReportQuerySchema,
  yearlyReportQuerySchema,
  reportRangeQuerySchema,
} from "./report.validation.js";
import { getCashFlowReport } from "./report.service.js";
import { getProfitLossReport } from "./report.service.js";
import {
  getDailyReport,
  getMonthlyReport,
  getYearlyReport,
  getOutstandingReport,
} from "./report.service.js";

// Daily report
export async function getDailyReportController(req: Request, res: Response) {
  const parsed = dailyReportQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid daily report parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getDailyReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Daily report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Daily report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch daily report",
    });
  }
}

// Monthly report
export async function getMonthlyReportController(req: Request, res: Response) {
  const parsed = monthlyReportQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid monthly report parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getMonthlyReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Monthly report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Monthly report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch monthly report",
    });
  }
}

// Yearly report
export async function getYearlyReportController(req: Request, res: Response) {
  const parsed = yearlyReportQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid yearly report parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getYearlyReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Yearly report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Yearly report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch yearly report",
    });
  }
}

// Outstanding report
export async function getOutstandingReportController(
  req: Request,
  res: Response
) {
  const parsed = reportRangeQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid outstanding report parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getOutstandingReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Outstanding report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Outstanding report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch outstanding report",
    });
  }
}

export async function getCashFlowReportController(
  req: Request,
  res: Response
) {
  const parsed = reportRangeQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid cash flow report parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getCashFlowReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Cash flow report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Cash flow report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch cash flow report",
    });
  }
}

export async function getProfitLossReportController(
  req: Request,
  res: Response
) {
  const parsed = reportRangeQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid profit and loss parameters",
      errors: parsed.error.issues,
    });
  }

  try {
    const report = await getProfitLossReport(parsed.data);

    return res.status(200).json({
      success: true,
      message: "Preliminary profit and loss report fetched successfully",
      data: report,
    });
  } catch (error) {
    console.error("Profit loss report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch profit and loss report",
    });
  }
}
