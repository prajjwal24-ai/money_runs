
import { randomUUID } from "node:crypto";
import { pool } from "../../config/database.js";
import type { CreateSaleInput } from "./sale.validation.js";

export async function createSale(data: CreateSaleInput) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Validate customer if provided.
    if (data.customer_id) {
      const customerResult = await client.query(
        `SELECT id
         FROM customers
         WHERE id = $1
           AND business_id = $2
           AND is_active = true
         FOR UPDATE`,
        [data.customer_id, data.business_id]
      );

      if (customerResult.rows.length === 0) {
        throw new Error(
          "Customer not found, inactive, or does not belong to this business"
        );
      }
    }

    const productIds = [
      ...new Set(data.items.map((item) => item.product_id)),
    ];

    const packageIds = data.items
      .filter((item) => item.package_id)
      .map((item) => item.package_id!);

    // 2. Fetch and lock products belonging to this business.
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

    // 3. Fetch and lock selected active packages.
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

      if (
        packageResult.rows.length !== new Set(packageIds).size
      ) {
        throw new Error(
          "One or more packages are invalid or inactive"
        );
      }

      for (const pkg of packageResult.rows) {
        packages.set(pkg.id, pkg);
      }
    }

    // 4. Calculate prices and stock deductions.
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
        throw new Error(
          "Package does not belong to this product"
        );
      }

      const quantity = item.quantity;

      const rawStockDeducted = selectedPackage
        ? quantity * Number(selectedPackage.package_size)
        : quantity;

      const stockDeducted = Number(
        rawStockDeducted.toFixed(3)
      );

      if (
        Math.abs(rawStockDeducted - stockDeducted) > 1e-9
      ) {
        throw new Error(
          "Stock deduction can have at most 3 decimal places"
        );
      }

      const unitPrice = selectedPackage
        ? Number(selectedPackage.selling_price)
        : Number(product.selling_price);

      const subtotalPaise = Math.round(
        unitPrice * quantity * 100
      );

      totalAmountPaise += subtotalPaise;

      return {
        product_id: item.product_id,
        package_id: selectedPackage?.id ?? null,
        quantity,
        unit_price: unitPrice,
        subtotal: subtotalPaise / 100,
        stock_quantity_deducted: stockDeducted,
        sale_unit: selectedPackage ? "package" : "loose",
        package_name_snapshot:
          selectedPackage?.package_name ?? null,
        package_size_snapshot: selectedPackage
          ? Number(selectedPackage.package_size)
          : null,
      };
    });

    // 5. Validate total stock required per product.
    const requiredStockByProduct = new Map<string, number>();

    for (const item of saleItems) {
      const currentRequired =
        requiredStockByProduct.get(item.product_id) ?? 0;

      requiredStockByProduct.set(
        item.product_id,
        currentRequired + item.stock_quantity_deducted
      );
    }

    for (const [productId, requiredStock] of requiredStockByProduct) {
      const product = products.get(productId)!;

      if (Number(product.stock_quantity) < requiredStock) {
        throw new Error(
          `Insufficient stock for ${product.name}`
        );
      }
    }

    const totalAmount = totalAmountPaise / 100;

    // 6. Generate invoice number.
    const invoiceNumber = `INV-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    // 7. Create sale record with optional customer.
    const saleResult = await client.query(
      `INSERT INTO sales (
         business_id,
         customer_id,
         invoice_number,
         total_amount
       )
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        data.business_id,
        data.customer_id ?? null,
        invoiceNumber,
        totalAmount,
      ]
    );

    const sale = saleResult.rows[0];

    // 8. Save sale items, deduct stock and record movements.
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

      // Deduct product stock.
      const stockResult = await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
           AND business_id = $3
         RETURNING stock_quantity`,
        [
          item.stock_quantity_deducted,
          item.product_id,
          data.business_id,
        ]
      );

      if (stockResult.rows.length === 0) {
        throw new Error("Stock update failed");
      }

      const newStock = Number(
        stockResult.rows[0].stock_quantity
      );

      const previousStock =
        newStock + item.stock_quantity_deducted;

      // Record stock movement.
      await client.query(
        `INSERT INTO stock_movements (
           business_id,
           product_id,
           movement_type,
           quantity_change,
           previous_stock,
           new_stock,
           sale_id,
           notes
         )
         VALUES ($1, $2, 'sale', $3, $4, $5, $6, $7)`,
        [
          data.business_id,
          item.product_id,
          -item.stock_quantity_deducted,
          previousStock,
          newStock,
          sale.id,
          `Stock deducted for invoice ${invoiceNumber}`,
        ]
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
       s.customer_id,
       c.name AS customer_name,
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

     LEFT JOIN customers c
       ON c.id = s.customer_id
      AND c.business_id = s.business_id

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
  // 1. Fetch sale with customer details.
  const saleResult = await pool.query(
    `SELECT
       s.*,
       c.name AS customer_name,
       c.phone AS customer_phone
     FROM sales s
     LEFT JOIN customers c
       ON c.id = s.customer_id
      AND c.business_id = s.business_id
     WHERE s.id = $1
       AND s.business_id = $2`,
    [saleId, businessId]
  );

  if (saleResult.rows.length === 0) {
    return null;
  }

  const sale = saleResult.rows[0];

  // 2. Fetch sale items.
  const itemsResult = await pool.query(
    `SELECT
       si.id,
       si.product_id,
       p.name AS product_name,
       p.sku,
       si.package_id,
       si.quantity,
       si.unit_price,
       si.subtotal,
       si.stock_quantity_deducted,
       si.sale_unit,
       si.package_name_snapshot,
       si.package_size_snapshot
     FROM sale_items si
     JOIN products p ON p.id = si.product_id
     WHERE si.sale_id = $1`,
    [saleId]
  );

  // 3. Fetch payment history.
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

  // 4. Calculate total paid in paise.
  const totalPaid = paymentsResult.rows.reduce(
    (sum, payment) =>
      sum + Math.round(Number(payment.amount) * 100),
    0
  );

  const totalAmount = Math.round(
    Number(sale.total_amount) * 100
  );

  // 5. Calculate pending amount.
  const pendingAmount = totalAmount - totalPaid;

  return {
    ...sale,
    items: itemsResult.rows,
    payments: paymentsResult.rows,
    total_paid: totalPaid / 100,
    pending_amount: pendingAmount / 100,
  };
}

