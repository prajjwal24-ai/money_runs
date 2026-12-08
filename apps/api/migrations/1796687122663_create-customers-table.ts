
import type { ColumnDefinitions, MigrationBuilder } from "node-pg-migrate";

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable("customers", {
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
    phone: {
      type: "varchar(15)",
    },
    email: {
      type: "varchar(255)",
    },
    address: {
      type: "text",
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

  pgm.createIndex("customers", "business_id");
  pgm.createIndex("customers", ["business_id", "name"]);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("customers");
}
