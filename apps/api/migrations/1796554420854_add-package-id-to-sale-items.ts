import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumn('sale_items', {
    package_id: {
      type: 'uuid',
      references: 'product_packages',
      onDelete: 'SET NULL',
      notNull: false,
    },
  });

  pgm.createIndex('sale_items', 'package_id');
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropIndex('sale_items', 'package_id');
  pgm.dropColumn('sale_items', 'package_id');
}