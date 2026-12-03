
import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable("products", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    business_id: {
      type: "uuid",
      notNull: true,
      references: "businesses",
      onDelete: "CASCADE",
    },
    name: {
      type: "varchar(150)",
      notNull: true,
    },
    sku: {
      type: "varchar(100)",
    },
    selling_price: {
      type: "numeric(12,2)",
      notNull: true,
      default: 0,
    },
    purchase_price: {
      type: "numeric(12,2)",
      notNull: true,
      default: 0,
    },
    stock_quantity: {
      type: "integer",
      notNull: true,
      default: 0,
    },
    low_stock_threshold: {
      type: "integer",
      notNull: true,
      default: 5,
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

  pgm.createIndex("products", "business_id");
  pgm.createIndex("products", ["business_id", "name"]);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("products");
}

