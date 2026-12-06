
import { randomUUID } from "node:crypto";
import { pool } from "../../config/database.js";
import type { CreateSaleInput } from "./sale.validation.js";

export async function createSale(data: CreateSaleInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const productIds = [...new Set(data.items.map((item) => item.product_id))];
    const packageIds = data.items
      .filter((item) => item.package_id)
      .map((item) => item.package_id!);

    // 1. Fetch and lock products belonging to this business.
    const productResult = await client.query(
      `SELECT id, name, selling_price, stock_quantity
       FROM products
       WHERE business_id = $1
         AND id = ANY($2::uuid[])
       FOR UPDATE`,
      [data.business_id, productIds]
    );

    if (productResult.rows.length !== productIds.length) {
      throw new Error("One or more products were not found");
    }

    const products = new Map(
      productResult.rows.map((product) => [product.id, product])
    );

    // 2. Fetch and lock selected active packages.
    const packages = new Map();

    if (packageIds.length > 0) {
      const packageResult = await client.query(
        `SELECT
           pp.id,
           pp.product_id,
           pp.package_name,
           pp.package_size,
           pp.selling_price
         FROM product_packages pp
         JOIN products p ON p.id = pp.product_id
         WHERE pp.id = ANY($1::uuid[])
           AND pp.product_id = ANY($2::uuid[])
           AND pp.is_active = true
           AND p.business_id = $3
         FOR UPDATE OF pp`,
        [packageIds, productIds, data.business_id]
      );

      if (packageResult.rows.length !== new Set(packageIds).size) {
        throw new Error("One or more packages are invalid or inactive");
      }

      for (const pkg of packageResult.rows) {
        packages.set(pkg.id, pkg);
      }
    }

    // 3. Calculate prices and stock deductions.
    let totalAmountPaise = 0;

    const saleItems = data.items.map((item) => {
      const product = products.get(item.product_id);

      if (!product) {
        throw new Error("Product not found");
      }

      const selectedPackage = item.package_id
        ? packages.get(item.package_id)
        : null;

      if (item.package_id && !selectedPackage) {
        throw new Error("Invalid package selected");
      }

      if (
        selectedPackage &&
        selectedPackage.product_id !== item.product_id
      ) {
        throw new Error("Package does not belong to this product");
      }

      const quantity = item.quantity;

      const stockDeducted = selectedPackage
        ? quantity * Number(selectedPackage.package_size)
        : quantity;

      // Stock supports maximum 3 decimal places.
      if (Number(stockDeducted.toFixed(3)) !== stockDeducted) {
        throw new Error("Stock deduction can have at most 3 decimal places");
      }

      if (Number(product.stock_quantity) < stockDeducted) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      const unitPrice = selectedPackage
        ? Number(selectedPackage.selling_price)
        : Number(product.selling_price);

      // Calculate monetary values in paise.
      const subtotalPaise = Math.round(unitPrice * quantity * 100);

      totalAmountPaise += subtotalPaise;

      return {
        product_id: item.product_id,
        package_id: selectedPackage?.id ?? null,
        quantity,
        unit_price: unitPrice,
        subtotal: subtotalPaise / 100,
        stock_quantity_deducted: stockDeducted,
        sale_unit: selectedPackage ? "package" : "loose",
        package_name_snapshot: selectedPackage?.package_name ?? null,
        package_size_snapshot: selectedPackage
          ? Number(selectedPackage.package_size)
          : null,
      };
    });

    const totalAmount = totalAmountPaise / 100;

    // 4. Generate invoice number.
    const invoiceNumber = `INV-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    // 5. Create sale record.
    const saleResult = await client.query(
      `INSERT INTO sales (
         business_id,
         invoice_number,
         total_amount
       )
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.business_id, invoiceNumber, totalAmount]
    );

    const sale = saleResult.rows[0];

    // 6. Save sale items and deduct stock.
    for (const item of saleItems) {
      await client.query(
        `INSERT INTO sale_items (
           sale_id,
           product_id,
           package_id,
           quantity,
           unit_price,
           subtotal,
           stock_quantity_deducted,
           sale_unit,
           package_name_snapshot,
           package_size_snapshot
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          sale.id,
          item.product_id,
          item.package_id,
          item.quantity,
          item.unit_price,
          item.subtotal,
          item.stock_quantity_deducted,
          item.sale_unit,
          item.package_name_snapshot,
          item.package_size_snapshot,
        ]
      );

      await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
           AND business_id = $3`,
        [item.stock_quantity_deducted, item.product_id, data.business_id]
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
    `SELECT
       s.id,
       s.business_id,
       s.invoice_number,
       s.total_amount,
       s.sale_date,

       COALESCE(p.total_paid, 0) AS total_paid,

       s.total_amount - COALESCE(p.total_paid, 0)
         AS pending_amount,

       CASE
         WHEN COALESCE(p.total_paid, 0) = 0
           THEN 'unpaid'

         WHEN COALESCE(p.total_paid, 0) >= s.total_amount
           THEN 'paid'

         ELSE 'partially_paid'
       END AS payment_status

     FROM sales s

     LEFT JOIN (
       SELECT
         sale_id,
         SUM(amount) AS total_paid
       FROM payments
       GROUP BY sale_id
     ) p ON p.sale_id = s.id

     WHERE s.business_id = $1

     ORDER BY s.sale_date DESC`,
    [businessId]
  );

  return result.rows;
}

export async function getSaleById(
  saleId: string,
  businessId: string
) {
  // Step 1: Fetch sale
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

  // Step 2: Fetch sale items
  const itemsResult = await pool.query(
    `SELECT
       si.id,
       si.product_id,
       p.name AS product_name,
       p.sku,
       si.quantity,
       si.unit_price,
       si.subtotal
     FROM sale_items si
     JOIN products p ON p.id = si.product_id
     WHERE si.sale_id = $1`,
    [saleId]
  );

  // Step 3: Fetch payment history
  const paymentsResult = await pool.query(
    `SELECT
       id,
       amount,
       payment_method,
       payment_date,
       reference_number,
       notes
     FROM payments
     WHERE sale_id = $1
     ORDER BY payment_date ASC`,
    [saleId]
  );

  // Step 4: Calculate total paid
  const totalPaid = paymentsResult.rows.reduce(
    (sum, payment) => sum + Math.round(Number(payment.amount) * 100),
    0
  );

  const totalAmount = Math.round(Number(sale.total_amount) * 100);

  // Step 5: Calculate pending amount
  const pendingAmount = totalAmount - totalPaid;

  return {
    ...sale,
    items: itemsResult.rows,
    payments: paymentsResult.rows,
    total_paid: totalPaid / 100,
    pending_amount: pendingAmount / 100,
  };
}