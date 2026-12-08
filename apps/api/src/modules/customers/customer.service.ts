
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
