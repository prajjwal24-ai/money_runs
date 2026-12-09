
import { pool } from "../../config/database.js";

import type {
  DailyReportQuery,
  MonthlyReportQuery,
  YearlyReportQuery,
} from "./report.validation.js";
import type { ReportRangeQuery } from "./report.validation.js";


// Get daily financial summary of a business
export async function getDailyReport(data: DailyReportQuery) {
  const result = await pool.query(
    `WITH selected_date AS (
       SELECT COALESCE(
         $2::date,
         (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
       ) AS report_date
     ),

     daily_sales AS (
       SELECT
         COUNT(*) AS total_sales,
         COALESCE(SUM(s.total_amount), 0) AS sales_amount
       FROM sales s
       CROSS JOIN selected_date d
       WHERE s.business_id = $1
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date =
             d.report_date
     ),

     sales_payments AS (
       SELECT
         COALESCE(SUM(p.amount), 0) AS received_against_daily_sales
       FROM sales s
       JOIN payments p ON p.sale_id = s.id
       CROSS JOIN selected_date d
       WHERE s.business_id = $1
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date =
             d.report_date
     ),

     daily_receipts AS (
       SELECT
         COALESCE(SUM(p.amount), 0) AS received_today
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       CROSS JOIN selected_date d
       WHERE s.business_id = $1
         AND (p.payment_date AT TIME ZONE 'Asia/Kolkata')::date =
             d.report_date
     ),

     daily_expenses AS (
       SELECT
         COUNT(*) AS total_expenses,
         COALESCE(SUM(e.amount), 0) AS expense_amount,
         COALESCE(SUM(payment_totals.total_paid), 0) AS paid_against_daily_expenses
       FROM expenses e
       CROSS JOIN selected_date d
       LEFT JOIN (
         SELECT
           expense_id,
           SUM(amount) AS total_paid
         FROM expense_payments
         GROUP BY expense_id
       ) payment_totals ON payment_totals.expense_id = e.id
       WHERE e.business_id = $1
         AND e.is_active = true
         AND e.expense_date = d.report_date
     ),

     daily_expense_payments AS (
       SELECT
         COALESCE(SUM(ep.amount), 0) AS paid_today
       FROM expense_payments ep
       JOIN expenses e ON e.id = ep.expense_id
       CROSS JOIN selected_date d
       WHERE e.business_id = $1
         AND e.is_active = true
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date =
             d.report_date
     )

     SELECT
       d.report_date,

       ds.total_sales,
       ds.sales_amount,

       sp.received_against_daily_sales,
       ds.sales_amount - sp.received_against_daily_sales
         AS pending_from_daily_sales,

       dr.received_today,

       de.total_expenses,
       de.expense_amount,

       de.paid_against_daily_expenses,
       de.expense_amount - de.paid_against_daily_expenses
         AS pending_daily_expenses,

       dep.paid_today

     FROM selected_date d
     CROSS JOIN daily_sales ds
     CROSS JOIN sales_payments sp
     CROSS JOIN daily_receipts dr
     CROSS JOIN daily_expenses de
     CROSS JOIN daily_expense_payments dep`,
    [data.business_id, data.date ?? null]
  );

  return result.rows[0];
}

// Get monthly financial summary
export async function getMonthlyReport(data: MonthlyReportQuery) {
  const result = await pool.query(
    `WITH period AS (
       SELECT
         make_date($2::int, $3::int, 1) AS start_date,
         (make_date($2::int, $3::int, 1) + interval '1 month')::date AS end_date
     ),
     sales_summary AS (
       SELECT
         COUNT(*) AS total_sales,
         COALESCE(SUM(s.total_amount), 0) AS sales_amount
       FROM sales s, period p
       WHERE s.business_id = $1
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     ),
     receipts AS (
       SELECT COALESCE(SUM(pay.amount), 0) AS received_amount
       FROM payments pay
       JOIN sales s ON s.id = pay.sale_id
       CROSS JOIN period p
       WHERE s.business_id = $1
         AND (pay.payment_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (pay.payment_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     ),
     expense_summary AS (
       SELECT
         COUNT(*) AS total_expenses,
         COALESCE(SUM(e.amount), 0) AS expense_amount
       FROM expenses e, period p
       WHERE e.business_id = $1
         AND e.is_active = true
         AND e.expense_date >= p.start_date
         AND e.expense_date < p.end_date
     ),
     expense_paid AS (
       SELECT COALESCE(SUM(ep.amount), 0) AS paid_amount
       FROM expense_payments ep
       JOIN expenses e ON e.id = ep.expense_id
       CROSS JOIN period p
       WHERE e.business_id = $1
         AND e.is_active = true
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     )
     SELECT
       $2::int AS year,
       $3::int AS month,
       ss.total_sales,
       ss.sales_amount,
       r.received_amount,
       ss.sales_amount - r.received_amount AS overall_sales_pending,
       es.total_expenses,
       es.expense_amount,
       ep.paid_amount AS expenses_paid_during_period,
       es.expense_amount - ep.paid_amount AS expense_balance_difference
     FROM sales_summary ss
     CROSS JOIN receipts r
     CROSS JOIN expense_summary es
     CROSS JOIN expense_paid ep`,
    [data.business_id, data.year, data.month]
  );

  return result.rows[0];
}

// Get yearly financial summary
export async function getYearlyReport(data: YearlyReportQuery) {
  const result = await pool.query(
    `WITH period AS (
       SELECT
         make_date($2::int, 1, 1) AS start_date,
         make_date($2::int + 1, 1, 1) AS end_date
     ),
     sales_summary AS (
       SELECT
         COUNT(*) AS total_sales,
         COALESCE(SUM(s.total_amount), 0) AS sales_amount
       FROM sales s, period p
       WHERE s.business_id = $1
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (s.sale_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     ),
     receipts AS (
       SELECT COALESCE(SUM(pay.amount), 0) AS received_amount
       FROM payments pay
       JOIN sales s ON s.id = pay.sale_id
       CROSS JOIN period p
       WHERE s.business_id = $1
         AND (pay.payment_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (pay.payment_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     ),
     expense_summary AS (
       SELECT
         COUNT(*) AS total_expenses,
         COALESCE(SUM(e.amount), 0) AS expense_amount
       FROM expenses e, period p
       WHERE e.business_id = $1
         AND e.is_active = true
         AND e.expense_date >= p.start_date
         AND e.expense_date < p.end_date
     ),
     expense_paid AS (
       SELECT COALESCE(SUM(ep.amount), 0) AS paid_amount
       FROM expense_payments ep
       JOIN expenses e ON e.id = ep.expense_id
       CROSS JOIN period p
       WHERE e.business_id = $1
         AND e.is_active = true
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date >= p.start_date
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date < p.end_date
     )
     SELECT
       $2::int AS year,
       ss.total_sales,
       ss.sales_amount,
       r.received_amount,
       ss.sales_amount - r.received_amount AS overall_sales_pending,
       es.total_expenses,
       es.expense_amount,
       ep.paid_amount AS expenses_paid_during_period,
       es.expense_amount - ep.paid_amount AS expense_balance_difference
     FROM sales_summary ss
     CROSS JOIN receipts r
     CROSS JOIN expense_summary es
     CROSS JOIN expense_paid ep`,
    [data.business_id, data.year]
  );

  return result.rows[0];
}



// Get customer and supplier outstanding balances
export async function getOutstandingReport(data: ReportRangeQuery) {
  const result = await pool.query(
    `WITH customer_dues AS (
       SELECT
         COALESCE(SUM(s.total_amount), 0) AS total_sales,
         COALESCE(SUM(COALESCE(p.paid, 0)), 0) AS total_received
       FROM sales s
       LEFT JOIN (
         SELECT sale_id, SUM(amount) AS paid
         FROM payments
         GROUP BY sale_id
       ) p ON p.sale_id = s.id
       WHERE s.business_id = $1
     ),
     supplier_dues AS (
       SELECT
         COALESCE(SUM(p.total_amount), 0) AS total_purchases,
         COALESCE(SUM(COALESCE(sp.paid, 0)), 0) AS total_paid
       FROM purchases p
       LEFT JOIN (
         SELECT purchase_id, SUM(amount) AS paid
         FROM supplier_payments
         GROUP BY purchase_id
       ) sp ON sp.purchase_id = p.id
       WHERE p.business_id = $1
     )
     SELECT
       cd.total_sales,
       cd.total_received,
       cd.total_sales - cd.total_received AS customer_outstanding,
       sd.total_purchases,
       sd.total_paid,
       sd.total_purchases - sd.total_paid AS supplier_outstanding
     FROM customer_dues cd
     CROSS JOIN supplier_dues sd`,
    [data.business_id]
  );

  return result.rows[0];
}



// Get cash flow for a selected date range
export async function getCashFlowReport(data: ReportRangeQuery) {
  const result = await pool.query(
    `WITH cash_in AS (
       SELECT
         COALESCE(SUM(p.amount), 0) AS customer_received
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       WHERE s.business_id = $1
         AND (p.payment_date AT TIME ZONE 'Asia/Kolkata')::date
             BETWEEN $2::date AND $3::date
     ),
     expense_out AS (
       SELECT
         COALESCE(SUM(ep.amount), 0) AS expense_paid
       FROM expense_payments ep
       JOIN expenses e ON e.id = ep.expense_id
       WHERE e.business_id = $1
         AND e.is_active = true
         AND (ep.payment_date AT TIME ZONE 'Asia/Kolkata')::date
             BETWEEN $2::date AND $3::date
     ),
     supplier_out AS (
       SELECT
         COALESCE(SUM(sp.amount), 0) AS supplier_paid
       FROM supplier_payments sp
       JOIN purchases p ON p.id = sp.purchase_id
       WHERE p.business_id = $1
         AND (sp.payment_date AT TIME ZONE 'Asia/Kolkata')::date
             BETWEEN $2::date AND $3::date
     )
     SELECT
       $2::date AS start_date,
       $3::date AS end_date,
       ci.customer_received,
       eo.expense_paid,
       so.supplier_paid,
       (ci.customer_received - eo.expense_paid - so.supplier_paid)
         AS net_cash_flow
     FROM cash_in ci
     CROSS JOIN expense_out eo
     CROSS JOIN supplier_out so`,
    [data.business_id, data.start_date, data.end_date]
  );

  return result.rows[0];
}



// Preliminary P&L: COGS is not included yet
export async function getProfitLossReport(data: ReportRangeQuery) {
  const result = await pool.query(
    `WITH revenue AS (
       SELECT
         COALESCE(SUM(total_amount), 0) AS total_revenue,
         COUNT(*) AS total_sales
       FROM sales
       WHERE business_id = $1
         AND (sale_date AT TIME ZONE 'Asia/Kolkata')::date
             BETWEEN $2::date AND $3::date
     ),
     operating_expenses AS (
       SELECT
         COALESCE(SUM(amount), 0) AS total_expenses,
         COUNT(*) AS expense_count
       FROM expenses
       WHERE business_id = $1
         AND is_active = true
         AND expense_date BETWEEN $2::date AND $3::date
     )
     SELECT
       $2::date AS start_date,
       $3::date AS end_date,
       r.total_sales,
       r.total_revenue,
       e.expense_count,
       e.total_expenses,
       (r.total_revenue - e.total_expenses)
         AS result_before_cogs
     FROM revenue r
     CROSS JOIN operating_expenses e`,
    [data.business_id, data.start_date, data.end_date]
  );

  return result.rows[0];
}
