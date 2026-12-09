
import { z } from "zod";

// Common business ID validation
const businessId = z.string().uuid("Invalid business ID");

// Daily report
export const dailyReportQuerySchema = z.object({
  business_id: businessId,
  date: z.string().date("Use YYYY-MM-DD").optional(),
});

// Monthly report
export const monthlyReportQuerySchema = z.object({
  business_id: businessId,
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});

// Yearly report
export const yearlyReportQuerySchema = z.object({
  business_id: businessId,
  year: z.coerce.number().int().min(2000).max(2100),
});

// Date range for other reports
export const reportRangeQuerySchema = z.object({
  business_id: businessId,
  start_date: z.string().date("Use YYYY-MM-DD"),
  end_date: z.string().date("Use YYYY-MM-DD"),
}).refine(
  (data) => data.start_date <= data.end_date,
  { message: "start_date must be before or equal to end_date" }
);

export type DailyReportQuery = z.infer<typeof dailyReportQuerySchema>;
export type MonthlyReportQuery = z.infer<typeof monthlyReportQuerySchema>;
export type YearlyReportQuery = z.infer<typeof yearlyReportQuerySchema>;
export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>;
