
import { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  // Store payments made to suppliers
  pgm.createTable("supplier_payments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    purchase_id: {
      type: "uuid",
      notNull: true,
      references: "purchases",
      onDelete: "RESTRICT",
    },
    amount: {
      type: "numeric(12,2)",
      notNull: true,
      check: "amount > 0",
    },
    payment_method: {
      type: "varchar(20)",
      notNull: true,
    },
    payment_date: {
      type: "timestamptz",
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
      type: "timestamptz",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  // Allow only supported payment methods
  pgm.addConstraint(
    "supplier_payments",
    "valid_supplier_payment_method",
    {
      check: "payment_method IN ('cash', 'upi', 'card', 'bank_transfer')",
    }
  );

  // Speed up payment history searches
  pgm.createIndex("supplier_payments", "purchase_id");
  pgm.createIndex("supplier_payments", "payment_date");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  // Remove supplier payment table
  pgm.dropTable("supplier_payments");
}

