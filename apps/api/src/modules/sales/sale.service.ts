
import { randomUUID } from "node:crypto";
import { pool } from "../../config/database.js";
import type { CreateSaleInput } from "./sale.validation.js";

export async function createSale(data: CreateSaleInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const productIds = data.items.map((item) => item.product_id);

    // Fetch and lock products belonging to this business.
    const productResult = await client.query(
      `SELECT id, name, selling_price, stock_quantity
       FROM products
       WHERE business_id = $1
         AND id = ANY($2::uuid[])
       FOR UPDATE`,
      [data.business_id, productIds]
    );

    if (productResult.rows.length !== data.items.length) {
      throw new Error("One or more products were not found");
    }

    const products = new Map(
      productResult.rows.map((product) => [product.id, product])
    );

    let totalAmount = 0;

    const saleItems = data.items.map((item) => {
      const product = products.get(item.product_id)!;

      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      const unitPrice = Number(product.selling_price);
      const subtotal = unitPrice * item.quantity;

      totalAmount += subtotal;

      return {
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unitPrice,
        subtotal,
      };
    });

    const invoiceNumber = `INV-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Create sale record.
    const saleResult = await client.query(
      `INSERT INTO sales (business_id, invoice_number, total_amount)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.business_id, invoiceNumber, totalAmount]
    );

    const sale = saleResult.rows[0];

    // Save sale items and deduct stock.
    for (const item of saleItems) {
      await client.query(
        `INSERT INTO sale_items (
          sale_id, product_id, quantity, unit_price, subtotal
        )
        VALUES ($1, $2, $3, $4, $5)`,
        [
          sale.id,
          item.product_id,
          item.quantity,
          item.unit_price,
          item.subtotal,
        ]
      );

      await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND business_id = $3`,
        [item.quantity, item.product_id, data.business_id]
      );
    }

    await client.query("COMMIT");

    return {
      ...sale,
      items: saleItems,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


export async function getSales(businessId: string) {
    
  const result = await pool.query(
    `SELECT *
     FROM sales
     WHERE business_id = $1
     ORDER BY sale_date DESC`,
    [businessId]
  );

  return result.rows;
}

export async function getSaleById(
  saleId: string,
  businessId: string
) {
  const saleResult = await pool.query(
    `SELECT *
     FROM sales
     WHERE id = $1 AND business_id = $2`,
    [saleId, businessId]
  );

  if (saleResult.rows.length === 0) {
    return null;
  }

  const sale = saleResult.rows[0];

  const itemsResult = await pool.query(
    `SELECT
       si.id,
       si.product_id,
       p.name AS product_name,
       si.quantity,
       si.unit_price,
       si.subtotal
     FROM sale_items si
     JOIN products p ON p.id = si.product_id
     WHERE si.sale_id = $1`,
    [saleId]
  );

  return {
    ...sale,
    items: itemsResult.rows,
  };
}
