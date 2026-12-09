
import { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  // Store main expense details
  pgm.createTable("expenses", {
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
    category: {
      type: "varchar(30)",
      notNull: true,
    },
    amount: {
      type: "numeric(12,2)",
      notNull: true,
      check: "amount > 0",
    },
    description: {
      type: "text",
    },
    expense_date: {
      type: "date",
      notNull: true,
      default: pgm.func(
        "((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date)"
      ),
    },
    is_active: {
      type: "boolean",
      notNull: true,
      default: true,
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  // Validate expense categories
  pgm.addConstraint("expenses", "valid_expense_category", {
    check:
      "category IN ('rent', 'electricity', 'salary', 'transport', 'maintenance', 'packaging', 'other')",
  });

  // Store individual payments for each expense
  pgm.createTable("expense_payments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    expense_id: {
      type: "uuid",
      notNull: true,
      references: "expenses",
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

  // Validate payment methods
  pgm.addConstraint(
    "expense_payments",
    "valid_expense_payment_method",
    {
      check:
        "payment_method IN ('cash', 'upi', 'card', 'bank_transfer')",
    }
  );

  // Add indexes for faster searches
  pgm.createIndex("expenses", "business_id");
  pgm.createIndex("expenses", "expense_date");
  pgm.createIndex("expenses", "category");

  pgm.createIndex("expense_payments", "expense_id");
  pgm.createIndex("expense_payments", "payment_date");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  // Drop child table first
  pgm.dropTable("expense_payments");
  pgm.dropTable("expenses");
}
