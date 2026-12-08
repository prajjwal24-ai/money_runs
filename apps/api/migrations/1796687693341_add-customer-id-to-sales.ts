
import type { ColumnDefinitions, MigrationBuilder } from "node-pg-migrate";

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumn("sales", {
    customer_id: {
      type: "uuid",
      notNull: false,
    },
  });

  // Ensure the customer belongs to the same business as the sale.
  pgm.addConstraint("customers", "unique_customer_business", {
    unique: ["id", "business_id"],
  });

  pgm.addConstraint("sales", "fk_sales_customer_business", {
    foreignKeys: {
      columns: ["customer_id", "business_id"],
      references: "customers(id, business_id)",
      onDelete: "RESTRICT",
    },
  });

  pgm.createIndex("sales", "customer_id");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropIndex("sales", "customer_id");

  pgm.dropConstraint("sales", "fk_sales_customer_business");
  pgm.dropConstraint("customers", "unique_customer_business");

  pgm.dropColumn("sales", "customer_id");
}
