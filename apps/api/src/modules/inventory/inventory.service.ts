import { pool } from "../../config/database.js";
import type {
  StockInInput,
  StockAdjustmentInput,
} from "./inventory.validation.js";
import type { StockHistoryQuery } from "./inventory.validation.js";
import type { LowStockQuery } from "./inventory.validation.js";

export async function stockIn(data: StockInInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find and lock product belonging to this business.
    const productResult = await client.query(
      `SELECT id, name, stock_quantity, stock_unit
       FROM products
       WHERE id = $1 AND business_id = $2
       FOR UPDATE`,
      [data.product_id, data.business_id]
    );

    if (productResult.rows.length === 0) {
      throw new Error("Product not found");
    }

    const product = productResult.rows[0];

    // 2. Calculate new stock.
    const previousStock = Number(product.stock_quantity);
    const newStock = Number(
      (previousStock + data.quantity).toFixed(3)
    );

    // 3. Update product stock.
    const updateResult = await client.query(
      `UPDATE products
       SET stock_quantity = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND business_id = $3
       RETURNING *`,
      [newStock, data.product_id, data.business_id]
    );

    // 4. Record stock movement.
    const movementResult = await client.query(
      `INSERT INTO stock_movements (
         business_id,
         product_id,
         movement_type,
         quantity_change,
         previous_stock,
         new_stock,
         notes
       )
       VALUES ($1, $2, 'stock_in', $3, $4, $5, $6)
       RETURNING *`,
      [
        data.business_id,
        data.product_id,
        data.quantity,
        previousStock,
        newStock,
        data.notes ?? null,
      ]
    );

    await client.query("COMMIT");

    return {
      product: updateResult.rows[0],
      movement: movementResult.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


export async function stockAdjustment(
  data: StockAdjustmentInput
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find and lock product.
    const productResult = await client.query(
      `SELECT id, name, stock_quantity
       FROM products
       WHERE id = $1 AND business_id = $2
       FOR UPDATE`,
      [data.product_id, data.business_id]
    );

    if (productResult.rows.length === 0) {
      throw new Error("Product not found");
    }

    const product = productResult.rows[0];

    // 2. Calculate adjusted stock.
    const previousStock = Number(product.stock_quantity);

    const newStock = Number(
      (previousStock + data.quantity_change).toFixed(3)
    );

    // 3. Prevent negative stock.
    if (newStock < 0) {
      throw new Error("Insufficient stock for adjustment");
    }

    // 4. Update product stock.
    const updateResult = await client.query(
      `UPDATE products
       SET stock_quantity = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND business_id = $3
       RETURNING *`,
      [newStock, data.product_id, data.business_id]
    );

    // 5. Record stock movement.
    const movementResult = await client.query(
      `INSERT INTO stock_movements (
         business_id,
         product_id,
         movement_type,
         quantity_change,
         previous_stock,
         new_stock,
         notes
       )
       VALUES ($1, $2, 'adjustment', $3, $4, $5, $6)
       RETURNING *`,
      [
        data.business_id,
        data.product_id,
        data.quantity_change,
        previousStock,
        newStock,
        data.notes,
      ]
    );

    await client.query("COMMIT");

    return {
      product: updateResult.rows[0],
      movement: movementResult.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Get complete stock history of a product
export async function getStockHistory(data: StockHistoryQuery) {
  // Check whether product belongs to this business
  const productResult = await pool.query(
    `SELECT id FROM products
     WHERE id = $1 AND business_id = $2`,
    [data.product_id, data.business_id]
  );

  if (productResult.rows.length === 0) {
    throw new Error("Product not found");
  }

  // Fetch stock movements, newest first
  const result = await pool.query(
    `SELECT
       id,
       movement_type,
       quantity_change,
       previous_stock,
       new_stock,
       sale_id,
       notes,
       created_at
     FROM stock_movements
     WHERE business_id = $1 AND product_id = $2
     ORDER BY created_at DESC, id DESC`,
    [data.business_id, data.product_id]
  );

  return result.rows;
}

// Get products that need restocking stock (stock_quantity <= low_stock_threshold)
export async function getLowStockProducts(data: LowStockQuery) {
  const result = await pool.query(
    `SELECT
       id,
       name,
       sku,
       stock_quantity,
       stock_unit,
       low_stock_threshold
     FROM products
     WHERE business_id = $1
       AND stock_quantity <= low_stock_threshold
     ORDER BY stock_quantity ASC`,
    [data.business_id]
  );

  return result.rows;
}
