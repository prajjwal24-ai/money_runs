
import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable("sale_items", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    sale_id: {
      type: "uuid",
      notNull: true,
      references: "sales",
      onDelete: "CASCADE",
    },
    product_id: {
      type: "uuid",
      notNull: true,
      references: "products",
      onDelete: "RESTRICT",
    },
    quantity: {
      type: "integer",
      notNull: true,
    },
    unit_price: {
      type: "numeric(12,2)",
      notNull: true,
    },
    subtotal: {
      type: "numeric(12,2)",
      notNull: true,
    },
    created_at: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  pgm.createIndex("sale_items", "sale_id");
  pgm.createIndex("sale_items", "product_id");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("sale_items");
}
