
import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  // Connect users with their businesses
  pgm.createTable("business_members", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    business_id: {
      type: "uuid",
      notNull: true,
      references: "businesses(id)",
      onDelete: "CASCADE",
    },
    user_id: {
      type: "text",
      notNull: true,
      references: '"user"(id)',
      onDelete: "CASCADE",
    },
    role: {
      type: "varchar(30)",
      notNull: true,
      default: "owner",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  // Prevent duplicate membership
  pgm.addConstraint("business_members", "unique_business_user", {
    unique: ["business_id", "user_id"],
  });

  // Allow only supported roles
  pgm.addConstraint("business_members", "valid_business_member_role", {
    check: "role IN ('owner', 'admin', 'staff')",
  });

  pgm.createIndex("business_members", "user_id");
  pgm.createIndex("business_members", "business_id");
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("business_members");
}
