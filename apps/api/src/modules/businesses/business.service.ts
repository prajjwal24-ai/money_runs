
import { pool } from "../../config/database.js";
import type {
  CreateBusinessInput,
  UpdateBusinessInput,
} from "./business.validation.js";

// Create business and assign its creator as owner
export async function createBusiness(
  data: CreateBusinessInput,
  userId: string
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const businessResult = await client.query(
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

    const business = businessResult.rows[0];

    // Assign the creator as the business owner
    await client.query(
      `INSERT INTO business_members (
        business_id, user_id, role
      )
      VALUES ($1, $2, 'owner')`,
      [business.id, userId]
    );

    await client.query("COMMIT");

    return business;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Get only businesses belonging to the logged-in user
export async function getBusinesses(userId: string) {
  const result = await pool.query(
    `SELECT b.*
     FROM businesses b
     INNER JOIN business_members bm
       ON bm.business_id = b.id
     WHERE bm.user_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows;
}

// Update business: owner and admin are allowed
export async function updateBusiness(
  id: string,
  userId: string,
  data: UpdateBusinessInput
) {
  const allowedFields: Record<string, string> = {
    name: "name",
    business_type: "business_type",
    phone: "phone",
    email: "email",
    address: "address",
  };

  const fields = Object.keys(data).filter(
    (field) => allowedFields[field] !== undefined
  );

  if (fields.length === 0) {
    return null;
  }

  const values = fields.map(
    (field) => data[field as keyof UpdateBusinessInput] ?? null
  );

  const setClause = fields
    .map(
      (field, index) =>
        `${allowedFields[field]} = $${index + 1}`
    )
    .join(", ");

  const result = await pool.query(
    `UPDATE businesses
     SET ${setClause}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${fields.length + 1}
       AND EXISTS (
         SELECT 1
         FROM business_members bm
         WHERE bm.business_id = businesses.id
           AND bm.user_id = $${fields.length + 2}
           AND bm.role IN ('owner', 'admin')
       )
     RETURNING *`,
    [...values, id, userId]
  );

  return result.rows[0] ?? null;
}

// Only the owner can delete a business
export async function deleteBusiness(
  id: string,
  userId: string
) {
  const result = await pool.query(
    `DELETE FROM businesses b
     WHERE b.id = $1
       AND EXISTS (
         SELECT 1
         FROM business_members bm
         WHERE bm.business_id = b.id
           AND bm.user_id = $2
           AND bm.role = 'owner'
       )
     RETURNING b.*`,
    [id, userId]
  );

  return result.rows[0] ?? null;
}
