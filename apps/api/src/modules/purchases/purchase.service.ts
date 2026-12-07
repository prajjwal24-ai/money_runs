import { pool } from "../../config/database.js";
import type { CreatePurchaseInput } from "./purchase.validation.js";
import type { PurchasesQuery } from "./purchase.validation.js";
import type {
  PurchaseDetailsQuery,
  PurchaseId,
} from "./purchase.validation.js";
// Create purchase and update stock together
export async function createPurchase(data: CreatePurchaseInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check whether supplier belongs to this business
    const supplierResult = await client.query(
      `SELECT id FROM suppliers
       WHERE id = $1 AND business_id = $2
       FOR UPDATE`,
      [data.supplier_id, data.business_id]
    );

    if (supplierResult.rows.length === 0) {
      throw new Error("Supplier not found");
    }

    let totalAmountPaise = 0;
    const purchaseItems = [];

    // Lock products and calculate purchase amounts
    for (const item of data.items) {
      const productResult = await client.query(
        `SELECT id, stock_quantity
         FROM products
         WHERE id = $1 AND business_id = $2
         FOR UPDATE`,
        [item.product_id, data.business_id]
      );

      if (productResult.rows.length === 0) {
        throw new Error(`Product not found: ${item.product_id}`);
      }

      // Calculate subtotal in paise to avoid currency rounding issues
      const subtotalPaise = Math.round(
        item.quantity * item.unit_cost * 100
      );

      totalAmountPaise += subtotalPaise;

      purchaseItems.push({
        ...item,
        subtotal: (subtotalPaise / 100).toFixed(2),
        previousStock: Number(productResult.rows[0].stock_quantity),
      });
    }

    const totalAmount = (totalAmountPaise / 100).toFixed(2);

    // Create purchase invoice
    const purchaseResult = await client.query(
      `INSERT INTO purchases (
        business_id,
        supplier_id,
        invoice_number,
        total_amount,
        purchase_date
      )
      VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, CURRENT_TIMESTAMP))
      RETURNING *`,
      [
        data.business_id,
        data.supplier_id,
        data.invoice_number,
        totalAmount,
        data.purchase_date ?? null,
      ]
    );

    const purchase = purchaseResult.rows[0];

    // Save purchase items and increase product stock
    for (const item of purchaseItems) {
      await client.query(
        `INSERT INTO purchase_items (
          purchase_id,
          product_id,
          quantity,
          unit_cost,
          subtotal
        )
        VALUES ($1, $2, $3, $4, $5)`,
        [
          purchase.id,
          item.product_id,
          item.quantity,
          item.unit_cost,
          item.subtotal,
        ]
      );

      // Increase current product stock
      const stockResult = await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity + $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND business_id = $3
         RETURNING stock_quantity`,
        [item.quantity, item.product_id, data.business_id]
      );

      const newStock = Number(stockResult.rows[0].stock_quantity);

      // Record the stock increase in history
      await client.query(
        `INSERT INTO stock_movements (
          business_id,
          product_id,
          movement_type,
          quantity_change,
          previous_stock,
          new_stock,
          notes
        )
        VALUES ($1, $2, 'purchase', $3, $4, $5, $6)`,
        [
          data.business_id,
          item.product_id,
          item.quantity,
          item.previousStock,
          newStock,
          `Stock added through purchase ${purchase.invoice_number}`,
        ]
      );
    }

    await client.query("COMMIT");

    return {
      ...purchase,
      items: purchaseItems.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_cost: item.unit_cost,
        subtotal: item.subtotal,
      })),
    };
  } catch (error) {
    // Undo all changes if any operation fails
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}


 // Get all purchases of a business
export async function getPurchases(data: PurchasesQuery) {
  const result = await pool.query(
    `SELECT
       p.id,
       p.business_id,
       p.supplier_id,
       s.name AS supplier_name,
       p.invoice_number,
       p.total_amount,
       p.purchase_date,
       p.created_at
     FROM purchases p
     JOIN suppliers s ON s.id = p.supplier_id
     WHERE p.business_id = $1
     ORDER BY p.purchase_date DESC`,
    [data.business_id]
  );

  return result.rows;
}


 // Get one purchase invoice with all its items
export async function getPurchaseById(
  params: PurchaseId,
  query: PurchaseDetailsQuery
) {
  // Fetch invoice details and supplier name
  const purchaseResult = await pool.query(
    `SELECT
       p.id,
       p.business_id,
       p.supplier_id,
       s.name AS supplier_name,
       p.invoice_number,
       p.total_amount,
       p.purchase_date,
       p.created_at
     FROM purchases p
     JOIN suppliers s ON s.id = p.supplier_id
     WHERE p.id = $1 AND p.business_id = $2`,
    [params.id, query.business_id]
  );

  // Check whether purchase exists
  if (purchaseResult.rows.length === 0) {
    throw new Error("Purchase not found");
  }

  // Fetch all products in this purchase
  const itemsResult = await pool.query(
    `SELECT
       pi.id,
       pi.product_id,
       pr.name AS product_name,
       pi.quantity,
       pr.stock_unit,
       pi.unit_cost,
       pi.subtotal
     FROM purchase_items pi
     JOIN products pr ON pr.id = pi.product_id
     WHERE pi.purchase_id = $1
     ORDER BY pi.id`,
    [params.id]
  );

  return {
    ...purchaseResult.rows[0],
    items: itemsResult.rows,
  };
}
