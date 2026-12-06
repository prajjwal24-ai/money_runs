
import { pool } from "../../config/database.js";
import type {
  CreatePackageInput,
  UpdatePackageInput,
} from "./package.validation.js";

export async function createPackage(data: CreatePackageInput) {
  // Check whether the parent product exists.
  const productResult = await pool.query(
    `SELECT id FROM products WHERE id = $1`,
    [data.product_id]
  );

  if (productResult.rows.length === 0) {
    throw new Error("Product not found");
  }

  const result = await pool.query(
    `INSERT INTO product_packages (
      product_id,
      package_name,
      package_size,
      selling_price
    )
    VALUES ($1, $2, $3, $4)
    RETURNING *`,
    [
      data.product_id,
      data.package_name,
      data.package_size,
      data.selling_price,
    ]
  );

  return result.rows[0];
}

export async function getPackages(productId: string) {
  const result = await pool.query(
    `SELECT *
     FROM product_packages
     WHERE product_id = $1
       AND is_active = true
     ORDER BY package_size ASC`,
    [productId]
  );

  return result.rows;
}

export async function updatePackage(
  id: string,
  data: UpdatePackageInput
) {
  const fields = Object.keys(data) as (keyof UpdatePackageInput)[];

  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE product_packages
     SET ${setClause},
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $${fields.length + 1}
     RETURNING *`,
    [...values, id]
  );

  return result.rows[0] ?? null;
}

export async function deactivatePackage(id: string) {
  const result = await pool.query(
    `UPDATE product_packages
     SET is_active = false,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING *`,
    [id]
  );

  return result.rows[0] ?? null;
}
