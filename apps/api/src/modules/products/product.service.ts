
import { pool } from "../../config/database.js";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "./product.validation.js";

export async function createProduct(data: CreateProductInput) {
  const query = `
    INSERT INTO products (
      business_id,
      name,
      sku,
      selling_price,
      purchase_price,
      stock_quantity,
      low_stock_threshold,
      stock_unit
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *;
  `;

  const values = [
    data.business_id,
    data.name,
    data.sku ?? null,
    data.selling_price,
    data.purchase_price,
    data.stock_quantity,
    data.low_stock_threshold,
    data.stock_unit,
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
}

export async function getProducts(businessId: string) {
  const result = await pool.query(
    `SELECT *
     FROM products
     WHERE business_id = $1
     ORDER BY created_at DESC`,
    [businessId]
  );

  return result.rows;
}

export async function updateProduct(
  id: string,
  businessId: string,
  data: UpdateProductInput
) {
  const fields = Object.keys(data) as (keyof UpdateProductInput)[];

  const values = fields.map((field) => data[field] ?? null);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const query = `
    UPDATE products
    SET ${setClause},
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $${fields.length + 1}
      AND business_id = $${fields.length + 2}
    RETURNING *;
  `;

  const result = await pool.query(query, [
    ...values,
    id,
    businessId,
  ]);

  return result.rows[0] ?? null;
}

export async function deleteProduct(id: string, businessId: string) {
  const result = await pool.query(
    `DELETE FROM products
     WHERE id = $1 AND business_id = $2
     RETURNING *`,
    [id, businessId]
  );

  return result.rows[0] ?? null;
}
