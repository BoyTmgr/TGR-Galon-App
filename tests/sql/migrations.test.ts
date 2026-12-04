import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Supabase SQL Migrations & Seed', () => {
  const schemaPath = resolve(process.cwd(), 'supabase/migrations/001_initial_schema_and_rls.sql');
  const rpcPath = resolve(process.cwd(), 'supabase/migrations/002_atomic_rpc_functions.sql');
  const grantPatchPath = resolve(
    process.cwd(),
    'supabase/migrations/003_grant_authenticated_permissions.sql',
  );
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

  it('memberikan GRANT eksplisit tabel, sequence, dan fungsi RPC ke role authenticated (mencegah error 42501)', () => {
    const schemaSql = readFileSync(schemaPath, 'utf-8');
    const rpcSql = readFileSync(rpcPath, 'utf-8');

    expect(schemaSql).toContain('GRANT USAGE ON SCHEMA public TO authenticated;');
    expect(schemaSql).toContain(
      'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;',
    );
    expect(schemaSql).toContain(
      'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;',
    );
    expect(rpcSql).toContain('TO authenticated;');

    expect(existsSync(grantPatchPath)).toBe(true);
    const patchSql = readFileSync(grantPatchPath, 'utf-8');
    expect(patchSql).toContain(
      'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;',
    );
    expect(patchSql).toContain('GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;');
  });
});
