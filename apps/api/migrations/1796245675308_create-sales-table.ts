
import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable("sales", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    business_id: {
      type: "uuid",
      notNull: true,
      references: "businesses",
      onDelete: "RESTRICT",
    },
    invoice_number: {
      type: "varchar(50)",
      notNull: true,
    },
    total_amount: {
      type: "numeric(12,2)",
      notNull: true,
      default: 0,
    },
    sale_date: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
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

  pgm.createIndex("sales", "business_id");
  pgm.addConstraint("sales", "unique_business_invoice", {
    unique: ["business_id", "invoice_number"],
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("sales");
}
