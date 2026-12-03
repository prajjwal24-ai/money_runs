
import { pool } from "../../config/database.js";
import type { CreateProductInput } from "./product.validation.js";

export async function createProduct(data: CreateProductInput) {
  const query = `
    INSERT INTO products (
      business_id,
      name,
      sku,
      selling_price,
      purchase_price,
      stock_quantity,
      low_stock_threshold
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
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
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
}

