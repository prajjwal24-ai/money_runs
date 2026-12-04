
import { pool } from "../../config/database.js";
import type {
  CreateBusinessInput,
  UpdateBusinessInput,
} from "./business.validation.js";

export async function createBusiness(data: CreateBusinessInput) {
  const result = await pool.query(
    `INSERT INTO businesses (
      name, business_type, phone, email, address
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *`,
    [
      data.name,
      data.business_type ?? null,
      data.phone ?? null,
      data.email ?? null,
      data.address ?? null,
    ]
  );

  return result.rows[0];
}

export async function getBusinesses() {
  const result = await pool.query(
    `SELECT * FROM businesses ORDER BY created_at DESC`
  );

  return result.rows;
}

export async function updateBusiness(
  id: string,
  data: UpdateBusinessInput
) {
  const fields = Object.keys(data) as (keyof UpdateBusinessInput)[];

  const values = fields.map((field) => data[field] ?? null);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE businesses
     SET ${setClause}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${fields.length + 1}
     RETURNING *`,
    [...values, id]
  );

  return result.rows[0] ?? null;
}

export async function deleteBusiness(id: string) {
  const result = await pool.query(
    `DELETE FROM businesses
     WHERE id = $1
     RETURNING *`,
    [id]
  );

  return result.rows[0] ?? null;
}
