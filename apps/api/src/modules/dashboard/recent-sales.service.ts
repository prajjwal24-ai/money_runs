import { pool } from "../../config/database.js";

export async function getRecentSales(
  businessId: string,
  limit: number
) {
  const result = await pool.query(
    `SELECT
      s.id,
      s.invoice_number,
      s.total_amount,
      s.sale_date,

      COALESCE(
        (SELECT SUM(p.amount)
         FROM payments p
         WHERE p.sale_id = s.id),
        0
      ) AS total_paid,

      s.total_amount - COALESCE(
        (SELECT SUM(p.amount)
         FROM payments p
         WHERE p.sale_id = s.id),
        0
      ) AS pending_amount,

      (SELECT COUNT(*)
       FROM sale_items si
       WHERE si.sale_id = s.id) AS total_items

    FROM sales s
    WHERE s.business_id = $1
    ORDER BY s.sale_date DESC
    LIMIT $2`,
    [businessId, limit]
  );

  return result.rows;
}