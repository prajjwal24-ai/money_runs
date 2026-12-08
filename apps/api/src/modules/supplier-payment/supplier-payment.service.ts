
import {pool} from "../../config/database.js";
import {
  type CreateSupplierPaymentInput,
  type SupplierPaymentHistoryInput,
} from "./supplier-payment.validation.js";
import type { SupplierDuesQuery } from "./supplier-payment.validation.js";

// Create a payment for a purchase
export const createSupplierPayment = async (
  data: CreateSupplierPaymentInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock purchase to prevent simultaneous payment conflicts
    const purchaseResult = await client.query(
      `SELECT id, total_amount
       FROM purchases
       WHERE id = $1 AND business_id = $2
       FOR UPDATE`,
      [data.purchase_id, data.business_id]
    );

    if (purchaseResult.rows.length === 0) {
      throw new Error("Purchase not found");
    }

    const purchase = purchaseResult.rows[0];

    // Calculate previous payments
    const paymentResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM supplier_payments
       WHERE purchase_id = $1`,
      [data.purchase_id]
    );

    // Convert amounts to paise for accurate comparison
    const totalAmountPaise = Math.round(
      Number(purchase.total_amount) * 100
    );

    const totalPaidPaise = Math.round(
      Number(paymentResult.rows[0].total_paid) * 100
    );

    const paymentPaise = Math.round(data.amount * 100);

    const outstandingPaise = totalAmountPaise - totalPaidPaise;

    // Reject payment if purchase is already fully paid
    if (outstandingPaise <= 0) {
      throw new Error("Purchase is already fully paid");
    }

    // Prevent payment greater than outstanding amount
    if (paymentPaise > outstandingPaise) {
      throw new Error("Payment exceeds outstanding amount");
    }

    // Insert the new payment
    const newPaymentResult = await client.query(
      `INSERT INTO supplier_payments (
        purchase_id,
        amount,
        payment_method,
        payment_date,
        reference_number,
        notes
      )
      VALUES (
        $1, $2, $3,
        COALESCE($4::timestamptz, CURRENT_TIMESTAMP),
        $5, $6
      )
      RETURNING *`,
      [
        data.purchase_id,
        data.amount,
        data.payment_method,
        data.payment_date ?? null,
        data.reference_number ?? null,
        data.notes ?? null,
      ]
    );

    // Calculate updated total after inserting payment
    const updatedPaymentResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM supplier_payments
       WHERE purchase_id = $1`,
      [data.purchase_id]
    );

    const updatedTotalPaidPaise = Math.round(
      Number(updatedPaymentResult.rows[0].total_paid) * 100
    );

    const updatedOutstandingPaise =
      totalAmountPaise - updatedTotalPaidPaise;

    const paymentStatus =
      updatedOutstandingPaise === 0
        ? "paid"
        : "partially_paid";

    await client.query("COMMIT");

    return {
      payment: newPaymentResult.rows[0],
      total_amount: (totalAmountPaise / 100).toFixed(2),
      total_paid: (updatedTotalPaidPaise / 100).toFixed(2),
      outstanding_amount: (updatedOutstandingPaise / 100).toFixed(2),
      payment_status: paymentStatus,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// Get payment history for a purchase
export const getSupplierPaymentHistory = async (
  data: SupplierPaymentHistoryInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");

    // Check whether purchase belongs to the business
    const purchaseResult = await client.query(
      `SELECT id, total_amount
       FROM purchases
       WHERE id = $1 AND business_id = $2`,
      [data.purchase_id, data.business_id]
    );

    if (purchaseResult.rows.length === 0) {
      throw new Error("Purchase not found");
    }

    const purchase = purchaseResult.rows[0];

    // Fetch all payment records
    const paymentsResult = await client.query(
      `SELECT *
       FROM supplier_payments
       WHERE purchase_id = $1
       ORDER BY payment_date ASC`,
      [data.purchase_id]
    );

    // Calculate total paid
    const totalPaidResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM supplier_payments
       WHERE purchase_id = $1`,
      [data.purchase_id]
    );

    const totalAmountPaise = Math.round(
      Number(purchase.total_amount) * 100
    );

    const totalPaidPaise = Math.round(
      Number(totalPaidResult.rows[0].total_paid) * 100
    );

    const outstandingPaise = totalAmountPaise - totalPaidPaise;

    // Determine payment status
    const paymentStatus =
      totalPaidPaise === 0
        ? "unpaid"
        : outstandingPaise === 0
          ? "paid"
          : "partially_paid";

    await client.query("COMMIT");

    return {
      purchase_id: purchase.id,
      total_amount: (totalAmountPaise / 100).toFixed(2),
      total_paid: (totalPaidPaise / 100).toFixed(2),
      outstanding_amount: (outstandingPaise / 100).toFixed(2),
      payment_status: paymentStatus,
      payments: paymentsResult.rows,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// Get supplier-wise outstanding dues
export const getSupplierDues = async (data: SupplierDuesQuery) => {
  const result = await pool.query(
    `WITH purchase_payments AS (
      SELECT
        purchase_id,
        COALESCE(SUM(amount), 0) AS total_paid
      FROM supplier_payments
      GROUP BY purchase_id
    ),
    supplier_totals AS (
      SELECT
        p.supplier_id,
        COUNT(p.id) AS total_purchases,
        SUM(p.total_amount) AS total_purchase_amount,
        SUM(COALESCE(pp.total_paid, 0)) AS total_paid,
        SUM(
          p.total_amount - COALESCE(pp.total_paid, 0)
        ) AS outstanding_amount,
        COUNT(*) FILTER (
          WHERE p.total_amount - COALESCE(pp.total_paid, 0) > 0
        ) AS pending_purchases
      FROM purchases p
      LEFT JOIN purchase_payments pp
        ON p.id = pp.purchase_id
      WHERE p.business_id = $1
      GROUP BY p.supplier_id
    )
    SELECT
      s.id AS supplier_id,
      s.name AS supplier_name,
      st.total_purchases,
      st.total_purchase_amount,
      st.total_paid,
      st.outstanding_amount,
      st.pending_purchases,
      SUM(st.outstanding_amount) OVER() AS total_business_outstanding
    FROM supplier_totals st
    JOIN suppliers s
      ON s.id = st.supplier_id
    WHERE s.business_id = $1
      AND st.outstanding_amount > 0
    ORDER BY st.outstanding_amount DESC`,
    [data.business_id]
  );

  return {
    total_suppliers_with_dues: result.rows.length,
    total_outstanding:
      result.rows.length > 0
        ? Number(result.rows[0].total_business_outstanding).toFixed(2)
        : "0.00",
    suppliers: result.rows.map((row) => ({
      supplier_id: row.supplier_id,
      supplier_name: row.supplier_name,
      total_purchases: Number(row.total_purchases),
      total_purchase_amount: Number(row.total_purchase_amount).toFixed(2),
      total_paid: Number(row.total_paid).toFixed(2),
      outstanding_amount: Number(row.outstanding_amount).toFixed(2),
      pending_purchases: Number(row.pending_purchases),
    })),
  };
};
