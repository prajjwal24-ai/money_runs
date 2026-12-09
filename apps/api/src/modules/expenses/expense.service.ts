
import { pool } from "../../config/database.js";
import type {
  CreateExpenseInput,
  UpdateExpenseInput,
  CreateExpensePaymentInput,
} from "./expense.validation.js";

// Create a new expense
export async function createExpense(
  data: CreateExpenseInput,
  businessId: string
) {
  const result = await pool.query(
    `INSERT INTO expenses (
      business_id, category, amount, description
    )
    VALUES ($1, $2, $3, $4)
    RETURNING *`,
    [
      businessId,
      data.category,
      data.amount,
      data.description ?? null,
    ]
  );

  return result.rows[0];
}

// Get all active expenses of a business
export async function getExpenses(businessId: string) {
  const result = await pool.query(
    `SELECT
       e.*,
       COALESCE(p.total_paid, 0) AS total_paid,
       e.amount - COALESCE(p.total_paid, 0) AS pending_amount,

       CASE
         WHEN COALESCE(p.total_paid, 0) = 0
           THEN 'unpaid'
         WHEN COALESCE(p.total_paid, 0) >= e.amount
           THEN 'paid'
         ELSE 'partially_paid'
       END AS payment_status

     FROM expenses e

     LEFT JOIN (
       SELECT
         expense_id,
         SUM(amount) AS total_paid
       FROM expense_payments
       GROUP BY expense_id
     ) p ON p.expense_id = e.id

     WHERE e.business_id = $1
       AND e.is_active = true

     ORDER BY e.expense_date DESC, e.created_at DESC`,
    [businessId]
  );

  return result.rows;
}

// Get expense details by ID
export async function getExpenseById(
  id: string,
  businessId: string
) {
  const result = await pool.query(
    `SELECT
       e.*,
       COALESCE(p.total_paid, 0) AS total_paid,
       e.amount - COALESCE(p.total_paid, 0) AS pending_amount,

       CASE
         WHEN COALESCE(p.total_paid, 0) = 0
           THEN 'unpaid'
         WHEN COALESCE(p.total_paid, 0) >= e.amount
           THEN 'paid'
         ELSE 'partially_paid'
       END AS payment_status

     FROM expenses e

     LEFT JOIN (
       SELECT
         expense_id,
         SUM(amount) AS total_paid
       FROM expense_payments
       GROUP BY expense_id
     ) p ON p.expense_id = e.id

     WHERE e.id = $1
       AND e.business_id = $2`,
    [id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Expense not found");
  }

  // Fetch individual payment records
  const paymentsResult = await pool.query(
    `SELECT *
     FROM expense_payments
     WHERE expense_id = $1
     ORDER BY payment_date DESC`,
    [id]
  );

  return {
    ...result.rows[0],
    payments: paymentsResult.rows,
  };
}

// Update expense details
export async function updateExpense(
  id: string,
  businessId: string,
  data: UpdateExpenseInput
) {
  const fields = Object.keys(data);
  const values = Object.values(data);

  if (fields.length === 0) {
    throw new Error("No expense details provided for update");
  }

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  // Do not allow total expense below the amount already paid
  let paymentCondition = "";

  if (data.amount !== undefined) {
    const amountIndex = fields.indexOf("amount") + 1;

    paymentCondition = `
      AND $${amountIndex} >= (
        SELECT COALESCE(SUM(amount), 0)
        FROM expense_payments
        WHERE expense_id = expenses.id
      )
    `;
  }

  const result = await pool.query(
    `UPDATE expenses
     SET ${setClause},
         updated_at = CURRENT_TIMESTAMP

     WHERE id = $${fields.length + 1}
       AND business_id = $${fields.length + 2}
       AND is_active = true
       ${paymentCondition}

     RETURNING *`,
    [...values, id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error(
      "Expense not found, inactive, or amount is less than amount already paid"
    );
  }

  return result.rows[0];
}

// Cancel an expense without deleting its financial history
export async function cancelExpense(
  id: string,
  businessId: string
) {
  const result = await pool.query(
    `UPDATE expenses
     SET is_active = false,
         updated_at = CURRENT_TIMESTAMP

     WHERE id = $1
       AND business_id = $2
       AND is_active = true

     RETURNING id, category, amount, is_active`,
    [id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Expense not found or already cancelled");
  }

  return result.rows[0];
}

// Record a full or partial payment against an expense
export async function createExpensePayment(
  expenseId: string,
  businessId: string,
  data: CreateExpensePaymentInput
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the expense to prevent simultaneous overpayments
    const expenseResult = await client.query(
      `SELECT id, amount
       FROM expenses
       WHERE id = $1
         AND business_id = $2
         AND is_active = true
       FOR UPDATE`,
      [expenseId, businessId]
    );

    if (expenseResult.rows.length === 0) {
      throw new Error("Expense not found or inactive");
    }

    // Insert only if the payment does not exceed the remaining amount
    const paymentResult = await client.query(
      `INSERT INTO expense_payments (
         expense_id,
         amount,
         payment_method,
         reference_number,
         notes
       )

       SELECT
         e.id,
         $3,
         $4,
         $5,
         $6

       FROM expenses e

       WHERE e.id = $1
         AND e.business_id = $2
         AND e.is_active = true

         AND $3::numeric <= (
           e.amount - (
             SELECT COALESCE(SUM(ep.amount), 0)
             FROM expense_payments ep
             WHERE ep.expense_id = e.id
           )
         )

       RETURNING *`,
      [
        expenseId,
        businessId,
        data.amount,
        data.payment_method,
        data.reference_number ?? null,
        data.notes ?? null,
      ]
    );

    if (paymentResult.rows.length === 0) {
      throw new Error("Payment exceeds the remaining expense amount");
    }

    // Calculate updated paid and pending amounts
    const summaryResult = await client.query(
      `SELECT
         e.amount AS total_amount,
         COALESCE(SUM(ep.amount), 0) AS total_paid,
         e.amount - COALESCE(SUM(ep.amount), 0) AS pending_amount

       FROM expenses e

       LEFT JOIN expense_payments ep
         ON ep.expense_id = e.id

       WHERE e.id = $1

       GROUP BY e.id`,
      [expenseId]
    );

    await client.query("COMMIT");

    return {
      payment: paymentResult.rows[0],
      summary: summaryResult.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
