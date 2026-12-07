
import { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  // 1. Store supplier details
  pgm.createTable("suppliers", {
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
    name: { type: "varchar(150)", notNull: true },
    phone: { type: "varchar(15)" },
    email: { type: "varchar(255)" },
    address: { type: "text" },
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

  // 2. Store purchase invoices
  pgm.createTable("purchases", {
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
    supplier_id: {
      type: "uuid",
      notNull: true,
      references: "suppliers",
      onDelete: "RESTRICT",
    },
    invoice_number: { type: "varchar(50)", notNull: true },
    total_amount: {
      type: "numeric(12,2)",
      notNull: true,
      check: "total_amount >= 0",
    },
    purchase_date: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("CURRENT_TIMESTAMP"),
    },
  });

  // Each business must have unique purchase invoice numbers
  pgm.addConstraint("purchases", "unique_business_purchase_invoice", {
    unique: ["business_id", "invoice_number"],
  });

  // 3. Store products included in each purchase
  pgm.createTable("purchase_items", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    purchase_id: {
      type: "uuid",
      notNull: true,
      references: "purchases",
      onDelete: "CASCADE",
    },
    product_id: {
      type: "uuid",
      notNull: true,
      references: "products",
      onDelete: "RESTRICT",
    },
    quantity: {
      type: "numeric(12,3)",
      notNull: true,
      check: "quantity > 0",
    },
    unit_cost: {
      type: "numeric(12,2)",
      notNull: true,
      check: "unit_cost >= 0",
    },
    subtotal: {
      type: "numeric(12,2)",
      notNull: true,
      check: "subtotal >= 0",
    },
  });

  // 4. Add indexes for faster searches
  pgm.createIndex("suppliers", "business_id");
  pgm.createIndex("purchases", "business_id");
  pgm.createIndex("purchases", "supplier_id");
  pgm.createIndex("purchase_items", "purchase_id");
  pgm.createIndex("purchase_items", "product_id");

  // 5. Allow purchase movements in stock history
  pgm.dropConstraint(
    "stock_movements",
    "valid_movement_type"
  );

  pgm.addConstraint(
    "stock_movements",
    "valid_movement_type",
    {
      check: "movement_type IN ('stock_in', 'adjustment', 'sale', 'purchase')",
    }
  );
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  // Remove purchase tables in reverse order
  pgm.dropTable("purchase_items");
  pgm.dropTable("purchases");
  pgm.dropTable("suppliers");

  // Restore the original movement types
  pgm.dropConstraint(
    "stock_movements",
    "valid_movement_type"
  );

  pgm.addConstraint(
    "stock_movements",
    "valid_movement_type",
    {
      check: "movement_type IN ('stock_in', 'adjustment', 'sale')",
    }
  );
}
