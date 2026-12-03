
import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable("payments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    sale_id: {
      type: "uuid",
      notNull: true,
      references: "sales",
      onDelete: "RESTRICT",
    },
    amount: {
      type: "numeric(12,2)",
      notNull: true,
    },
    payment_method: {
      type: "varchar(20)",
      notNull: true,
    },
    payment_date: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
    reference_number: {
      type: "varchar(100)",
    },
    notes: {
      type: "text",
    },
    created_at: {
      type: "timestamp with time zone",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  pgm.addConstraint("payments", "payments_amount_positive", {
    check: "amount > 0",
  });

  pgm.addConstraint("payments", "payments_method_valid", {
    check: "payment_method IN ('cash', 'upi', 'card', 'bank_transfer')",
  });

  pgm.createIndex("payments", "sale_id");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("payments");
}
