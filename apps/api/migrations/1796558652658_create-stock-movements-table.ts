import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('stock_movements', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    business_id: {
      type: 'uuid',
      notNull: true,
      references: 'businesses(id)',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: 'uuid',
      notNull: true,
      references: 'products(id)',
      onDelete: 'RESTRICT',
    },
    movement_type: {
      type: 'varchar(20)',
      notNull: true,
    },
    quantity_change: {
      type: 'numeric(12,3)',
      notNull: true,
    },
    previous_stock: {
      type: 'numeric(12,3)',
      notNull: true,
    },
    new_stock: {
      type: 'numeric(12,3)',
      notNull: true,
    },
    sale_id: {
      type: 'uuid',
      references: 'sales(id)',
      onDelete: 'SET NULL',
    },
    notes: {
      type: 'text',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP'),
    },
  });

  pgm.addConstraint('stock_movements', 'valid_movement_type', {
    check: "movement_type IN ('stock_in', 'adjustment', 'sale')",
  });

  pgm.addConstraint('stock_movements', 'valid_stock_change', {
    check: 'quantity_change <> 0 AND previous_stock >= 0 AND new_stock >= 0',
  });

  pgm.createIndex('stock_movements', 'business_id');
  pgm.createIndex('stock_movements', 'product_id');
  pgm.createIndex('stock_movements', 'created_at');
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('stock_movements');
}