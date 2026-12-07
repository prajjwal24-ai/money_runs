import { pool } from "../../config/database.js";
import type {
  CreateSupplierInput,
  UpdateSupplierInput,
  SuppliersQuery,
} from "./supplier.validation.js";

// Create a new supplier
export async function createSupplier(data: CreateSupplierInput) {
  const result = await pool.query(
    `INSERT INTO suppliers (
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

// Get all suppliers of a business
export async function getSuppliers(data: SuppliersQuery) {
  const result = await pool.query(
    `SELECT *
     FROM suppliers
     WHERE business_id = $1
     ORDER BY created_at DESC`,
    [data.business_id]
  );

  return result.rows;
}

// Update supplier details
export async function updateSupplier(
  id: string,
  businessId: string,
  data: UpdateSupplierInput
) {
  // Update only the fields provided by the user
  const fields = Object.keys(data);
  const values = Object.values(data);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE suppliers
     SET ${setClause}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${fields.length + 1}
       AND business_id = $${fields.length + 2}
     RETURNING *`,
    [...values, id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Supplier not found");
  }

  return result.rows[0];
}

// Delete a supplier
export async function deleteSupplier(id: string, businessId: string) {
  const result = await pool.query(
    `DELETE FROM suppliers
     WHERE id = $1 AND business_id = $2
     RETURNING id`,
    [id, businessId]
  );

  if (result.rows.length === 0) {
    throw new Error("Supplier not found");
  }

  return result.rows[0];
}
