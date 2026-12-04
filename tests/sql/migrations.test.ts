import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Supabase SQL Migrations & Seed', () => {
  const schemaPath = resolve(process.cwd(), 'supabase/migrations/001_initial_schema_and_rls.sql');
  const rpcPath = resolve(process.cwd(), 'supabase/migrations/002_atomic_rpc_functions.sql');
  const seedPath = resolve(process.cwd(), 'supabase/seed.sql');

  it('mendefinisikan 8 tabel utama dengan RLS aktif', () => {
    expect(existsSync(schemaPath)).toBe(true);
    const sql = readFileSync(schemaPath, 'utf-8');
    const tables = [
      'branches',
      'products',
      'stock_purchases',
      'shift_logs',
      'transactions',
      'transaction_details',
      'operational_expenses',
      'stock_adjustments',
    ];
    for (const table of tables) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
      expect(sql).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it('mendefinisikan 6 fungsi RPC atomik utama', () => {
    expect(existsSync(rpcPath)).toBe(true);
    const sql = readFileSync(rpcPath, 'utf-8');
    const rpcs = [
      'record_sale',
      'record_pertashop_shift',
      'record_stock_purchase',
      'settle_kasbon',
      'adjust_stock',
      'void_transaction',
    ];
    for (const fn of rpcs) {
      expect(sql).toContain(`CREATE OR REPLACE FUNCTION ${fn}`);
    }
  });

  it('menyediakan data awal cabang Pertashop & Toko di seed.sql', () => {
    expect(existsSync(seedPath)).toBe(true);
    const seed = readFileSync(seedPath, 'utf-8');
    expect(seed).toContain("'Pertashop'");
    expect(seed).toContain("'Toko'");
  });
});
