
import { pool } from "../../config/database.js"; //important file for frontend beacuse here we get req from frontend and send it to backend 

export async function getDashboardSummary(businessId: string) {
  const result = await pool.query(
    `SELECT
      (SELECT COALESCE(SUM(total_amount), 0)
       FROM sales
       WHERE business_id = $1) AS total_sales,

      (SELECT COUNT(*)
       FROM sales
       WHERE business_id = $1) AS total_orders,

      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       WHERE s.business_id = $1) AS total_payments_received,

      (SELECT COALESCE(SUM(s.total_amount), 0)
       FROM sales s
       WHERE s.business_id = $1)
      -
      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       WHERE s.business_id = $1) AS pending_amount,

      (SELECT COUNT(*)
       FROM products
       WHERE business_id = $1) AS total_products,

      (SELECT COUNT(*)
       FROM products
       WHERE business_id = $1
         AND stock_quantity <= low_stock_threshold)
       AS low_stock_count
    `,
    [businessId]
  );

  return result.rows[0];
}
