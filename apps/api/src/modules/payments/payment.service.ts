
import { pool } from "../../config/database.js";
import type { CreatePaymentInput } from "./payment.validation.js";

export async function createPayment(data: CreatePaymentInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the sale to prevent simultaneous overpayments.
    const saleResult = await client.query(
      `SELECT id, total_amount
       FROM sales
       WHERE id = $1
       FOR UPDATE`,
      [data.sale_id]
    );

    if (saleResult.rows.length === 0) {
      throw new Error("Sale not found");
    }

    const sale = saleResult.rows[0];

    // Calculate total payments already received.
    const paymentResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM payments
       WHERE sale_id = $1`,
      [data.sale_id]
    );

    const totalAmountInPaise = Math.round(
      Number(sale.total_amount) * 100
    );

    const totalPaidInPaise = Math.round(
      Number(paymentResult.rows[0].total_paid) * 100
    );

    const newPaymentInPaise = Math.round(data.amount * 100);

    const remainingInPaise =
      totalAmountInPaise - totalPaidInPaise;

    if (newPaymentInPaise > remainingInPaise) {
      throw new Error("Payment exceeds pending amount");
    }

    // Save payment.
    const result = await client.query(
      `INSERT INTO payments (
        sale_id,
        amount,
        payment_method,
        reference_number,
        notes
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        data.sale_id,
        data.amount,
        data.payment_method,
        data.reference_number ?? null,
        data.notes ?? null,
      ]
    );

    await client.query("COMMIT");
    
    return {
      payment: result.rows[0],
      total_paid: (totalPaidInPaise + newPaymentInPaise) / 100,
      pending_amount: (remainingInPaise - newPaymentInPaise) / 100,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
