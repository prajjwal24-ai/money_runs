
import type { ColumnDefinitions, MigrationBuilder } from "node-pg-migrate";

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  // 1. Support fractional product stock
  pgm.alterColumn("products", "stock_quantity", {
    type: "numeric(12,3)",
  });

  pgm.alterColumn("products", "low_stock_threshold", {
    type: "numeric(12,3)",
  });

  // 2. Define product's base stock unit
  pgm.addColumn("products", {
    stock_unit: {
      type: "varchar(20)",
      notNull: true,
      default: "piece",
    },
  });

  // 3. Support fractional sale quantities
  pgm.alterColumn("sale_items", "quantity", {
    type: "numeric(12,3)",
  });

  // 4. Store the actual quantity deducted from product stock
  pgm.addColumn("sale_items", {
    stock_quantity_deducted: {
      type: "numeric(12,3)",
      notNull: true,
      default: 0,
    },
    sale_unit: {
      type: "varchar(20)",
      notNull: true,
      default: "loose",
    },
    package_name_snapshot: {
      type: "varchar(100)",
    },
    package_size_snapshot: {
      type: "numeric(12,3)",
    },
  });

  // Existing sales were loose sales.
  pgm.sql(`
    UPDATE sale_items
    SET stock_quantity_deducted = quantity;
  `);

  // 5. Configurable package definitions
  pgm.createTable("product_packages", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    product_id: {
      type: "uuid",
      notNull: true,
      references: "products",
      onDelete: "CASCADE",
    },
    package_name: {
      type: "varchar(100)",
      notNull: true,
    },
    package_size: {
      type: "numeric(12,3)",
      notNull: true,
    },
    selling_price: {
      type: "numeric(12,2)",
      notNull: true,
    },
    is_active: {
      type: "boolean",
      notNull: true,
      default: true,
    },
    created_at: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
    updated_at: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  pgm.addConstraint("product_packages", "positive_package_size", {
    check: "package_size > 0",
  });

  pgm.addConstraint("product_packages", "non_negative_package_price", {
    check: "selling_price >= 0",
  });

  pgm.createIndex("product_packages", "product_id");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("product_packages");

  pgm.dropColumn("sale_items", [
    "stock_quantity_deducted",
    "sale_unit",
    "package_name_snapshot",
    "package_size_snapshot",
  ]);

  pgm.alterColumn("sale_items", "quantity", {
    type: "integer",
    using: "ROUND(quantity)::integer",
  });

  pgm.dropColumn("products", "stock_unit");

  pgm.alterColumn("products", "stock_quantity", {
    type: "integer",
    using: "ROUND(stock_quantity)::integer",
  });

  pgm.alterColumn("products", "low_stock_threshold", {
    type: "integer",
    using: "ROUND(low_stock_threshold)::integer",
  });
}
