
import { pool } from "../../config/database.js";
import type {
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerQuery,
} from "./customer.validation.js";

// Create a new customer
export async function createCustomer(data: CreateCustomerInput) {
  const result = await pool.query(
    `INSERT INTO customers (
      business_id, name, phone, email, address
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *`,
    [
      data.business_id,
      data.name,
      data.phone ?? null,
      data.email ?? null,
      data.address ?? null,
    ]
  );

  return result.rows[0];
}

// Get all active customers of a business
export async function getCustomers(data: CustomerQuery) {
  const result = await pool.query(
    `SELECT *
     FROM customers
     WHERE business_id = $1
       AND is_active = true
       AND (
         $2::text IS NULL
         OR name ILIKE '%' || $2 || '%'
         OR phone ILIKE '%' || $2 || '%'
       )
     ORDER BY created_at DESC`,
    [data.business_id, data.search ?? null]
  );

  return result.rows;
}

// Get customer by ID
export async function getCustomerById(
  id: string,
  businessId: string
) {
  const result = await pool.query(
    `SELECT *
     FROM customers
     WHERE id = $1
       AND business_id = $2`,
    [id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Customer not found");
  }

  return result.rows[0];
}

// Update customer details
export async function updateCustomer(
  id: string,
  businessId: string,
  data: UpdateCustomerInput
) {
  const { business_id, ...updates } = data;

  const fields = Object.keys(updates);
  const values = Object.values(updates);

  if (fields.length === 0) {
    throw new Error("No customer details provided for update");
  }

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE customers
     SET ${setClause}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${fields.length + 1}
       AND business_id = $${fields.length + 2}
       AND is_active = true
     RETURNING *`,
    [...values, id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Customer not found");
  }

  return result.rows[0];
}

// Deactivate a customer instead of deleting financial history
export async function deactivateCustomer(
  id: string,
  businessId: string
) {
  const result = await pool.query(
    `UPDATE customers
     SET is_active = false,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND business_id = $2
       AND is_active = true
     RETURNING id, name, is_active`,
    [id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Customer not found or already inactive");
  }

  return result.rows[0];
}



// Get all sales and payment details of a customer
export async function getCustomerSalesHistory(
  customerId: string,
  businessId: string
) {
  // Check whether customer exists in this business.
  const customerResult = await pool.query(
    `SELECT id, name, phone
     FROM customers
     WHERE id = $1
       AND business_id = $2`,
    [customerId, businessId]
  );

  if (customerResult.rows.length === 0) {
    throw new Error("Customer not found");
  }

  // Fetch sales with their payment summaries.
  const salesResult = await pool.query(
    `SELECT
       s.id,
       s.invoice_number,
       s.total_amount,
       s.sale_date,

       COALESCE(p.total_paid, 0) AS total_paid,

       s.total_amount - COALESCE(p.total_paid, 0)
         AS pending_amount,

       CASE
         WHEN COALESCE(p.total_paid, 0) = 0
           THEN 'unpaid'

         WHEN COALESCE(p.total_paid, 0) >= s.total_amount
           THEN 'paid'

         ELSE 'partially_paid'
       END AS payment_status

     FROM sales s

     LEFT JOIN (
       SELECT
         sale_id,
         SUM(amount) AS total_paid
       FROM payments
       GROUP BY sale_id
     ) p ON p.sale_id = s.id

     WHERE s.customer_id = $1
       AND s.business_id = $2

     ORDER BY s.sale_date DESC`,
    [customerId, businessId]
  );

  return {
    customer: customerResult.rows[0],
    sales: salesResult.rows,
  };
}

// Get outstanding dues of all customers in a business
export async function getCustomerOutstandingDues(
  businessId: string
) {
  const result = await pool.query(
    `SELECT
       c.id AS customer_id,
       c.name AS customer_name,
       c.phone,

       COUNT(s.id) AS total_sales,

       COALESCE(SUM(s.total_amount), 0) AS total_sales_amount,

       COALESCE(SUM(payment_totals.total_paid), 0) AS total_paid,

       SUM(
  s.total_amount - COALESCE(payment_totals.total_paid, 0)
) AS outstanding_amount

     FROM customers c

     INNER JOIN sales s
       ON s.customer_id = c.id
      AND s.business_id = c.business_id

     LEFT JOIN (
       SELECT
         sale_id,
         SUM(amount) AS total_paid
       FROM payments
       GROUP BY sale_id
     ) payment_totals
       ON payment_totals.sale_id = s.id

     WHERE c.business_id = $1

     GROUP BY c.id, c.name, c.phone

     HAVING SUM(
       s.total_amount - COALESCE(payment_totals.total_paid, 0)
     ) > 0

     ORDER BY outstanding_amount DESC`,
    [businessId]
  );

  return result.rows;
}
