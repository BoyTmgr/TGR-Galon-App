# Aplikasi Pencatatan Usaha (Pertashop & Toko) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Membangun aplikasi web PWA *mobile-first* gratis (Rp0) yang ramah orang tua untuk memisahkan pencatatan kas, stok (liter desimal & satuan utuh), kasbon, dan untung bersih berbasis HPP historis antara unit usaha **Pertashop** dan **Toko Umum/BBM Eceran**.

**Architecture:** Single-Page Application (SPA) & Progressive Web App (PWA) berbasis React + TypeScript + Vite + Tailwind CSS yang di-host di Firebase Hosting (Spark Plan) dan terhubung langsung ke Supabase (PostgreSQL + Auth + RLS). Seluruh operasi perubahan stok dan uang dijalankan secara atomik melalui 6 fungsi RPC PL/pgSQL (`SECURITY INVOKER`) di PostgreSQL agar bebas selisih stok/uang, sementara logika kalkulasi dan UI dikembangkan dengan pendekatan TDD (`@test-driven-development`).

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `vite-plugin-pwa`, `@supabase/supabase-js`, `lucide-react`, Vitest, React Testing Library (`jsdom`), Supabase PostgreSQL + Auth + RLS, Firebase Hosting.

---

### Task 1: Bootstrap Proyek React + Vite + Tailwind + PWA + Vitest

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `.env.example`
- Create: `src/index.css`
- Create: `src/vite-env.d.ts`
- Create: `src/test/setup.ts`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Test: `src/App.test.tsx`

**Step 1: Buat file konfigurasi proyek & instal dependensi**

Buat `package.json`:
```json
{
  "name": "pencatatan-usaha-pertashop-toko",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.49.1",
    "lucide-react": "^0.475.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.6",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.2.0",
    "@testing-library/user-event": "^14.6.1",
    "@types/react": "^19.0.8",
    "@types/react-dom": "^19.0.3",
    "@vitejs/plugin-react": "^4.3.4",
    "jsdom": "^26.0.0",
    "tailwindcss": "^4.0.6",
    "typescript": "~5.7.2",
    "vite": "^6.1.0",
    "vite-plugin-pwa": "^0.21.1",
    "vitest": "^3.0.5"
  }
}
```

Buat `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src", "tests"]
}
```

Buat `vite.config.ts`:
```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Catatan Usaha Pertashop & Toko',
        short_name: 'Usaha Keluarga',
        description: 'Aplikasi Pencatatan Pertashop & Toko Umum',
        theme_color: '#1d4ed8',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'id',
        icons: [
          {
            src: '/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
          },
          {
            src: '/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
          },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
```

Buat `index.html`, `.env.example`, `src/index.css`, `src/vite-env.d.ts`, `src/test/setup.ts`, dan `src/main.tsx`:

`index.html`:
```html
<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <title>Catatan Usaha - Pertashop & Toko</title>
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`.env.example`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

`src/index.css`:
```css
@import "tailwindcss";

html {
  font-size: 16px;
}
```

`src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />
```

`src/test/setup.ts`:
```ts
import '@testing-library/jest-dom';
```

`src/main.tsx`:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

Jalankan: `npm install`

**Step 2: Write the failing smoke test**

Buat `src/App.tsx` kosong sementara (`export default function App() { return null; }`) lalu buat `src/App.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App bootstrap', () => {
  it('menampilkan judul aplikasi usaha keluarga', () => {
    render(<App />);
    expect(screen.getByText(/Catatan Usaha Keluarga/i)).toBeInTheDocument();
  });
});
```

**Step 3: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Unable to find an element with the text: /Catatan Usaha Keluarga/i`

**Step 4: Write minimal implementation**

Perbarui `src/App.tsx`:
```tsx
export default function App() {
  return (
    <main className="min-h-screen p-4">
      <h1 className="text-2xl font-bold text-slate-900">Catatan Usaha Keluarga</h1>
    </main>
  );
}
```

Buat ikon SVG sederhana di `public/icon-192.svg` dan `public/icon-512.svg` agar manifest PWA valid.

**Step 5: Run test to verify it passes & commit**

Run: `npm test`
Expected: PASS (1 test passed)

```bash
git add .
git commit -m "chore: bootstrap react vite tailwind pwa and vitest setup"
```

---

### Task 2: Skema Database PostgreSQL, RLS, Data Awal, & 6 Fungsi RPC Atomik

**Files:**
- Create: `supabase/migrations/001_initial_schema_and_rls.sql`
- Create: `supabase/migrations/002_atomic_rpc_functions.sql`
- Create: `supabase/seed.sql`
- Create: `src/types/database.ts`
- Test: `tests/sql/migrations.test.ts`

**Step 1: Write the failing migration verification test**

Buat `tests/sql/migrations.test.ts`:
```ts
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
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/sql/migrations.test.ts`
Expected: FAIL — `expected false to be true`

**Step 3: Write SQL migrations, seed data, and TypeScript types**

Buat `supabase/migrations/001_initial_schema_and_rls.sql`:
```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  is_decimal BOOLEAN NOT NULL DEFAULT FALSE,
  stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
  current_cost_price NUMERIC(12, 2) NOT NULL CHECK (current_cost_price >= 0),
  selling_price NUMERIC(12, 2) NOT NULL CHECK (selling_price >= 0),
  min_stock_alert NUMERIC(10, 2) NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  product_id UUID NOT NULL REFERENCES products(id),
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  unit_cost_price NUMERIC(12, 2) NOT NULL CHECK (unit_cost_price >= 0),
  total_cost NUMERIC(14, 2) NOT NULL,
  previous_stock NUMERIC(12, 2) NOT NULL,
  new_weighted_cost NUMERIC(12, 2) NOT NULL,
  supplier_note TEXT,
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shift_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  product_id UUID NOT NULL REFERENCES products(id),
  meter_start NUMERIC(12, 2) NOT NULL,
  meter_end NUMERIC(12, 2) NOT NULL CHECK (meter_end > meter_start),
  total_liters NUMERIC(12, 2) NOT NULL,
  unit_cost_at_shift NUMERIC(12, 2) NOT NULL,
  selling_price_at_shift NUMERIC(12, 2) NOT NULL,
  total_revenue NUMERIC(14, 2) NOT NULL,
  total_profit NUMERIC(14, 2) NOT NULL,
  cash_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  qris_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  transfer_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  kasbon_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  physical_cash_counted NUMERIC(14, 2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  shift_log_id UUID REFERENCES shift_logs(id),
  total_revenue NUMERIC(14, 2) NOT NULL,
  total_profit NUMERIC(14, 2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'TUNAI',
  payment_status VARCHAR(20) NOT NULL DEFAULT 'LUNAS',
  customer_name VARCHAR(100),
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transaction_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  cost_price_at_sale NUMERIC(12, 2) NOT NULL,
  selling_price_at_sale NUMERIC(12, 2) NOT NULL,
  subtotal_revenue NUMERIC(14, 2) NOT NULL,
  subtotal_profit NUMERIC(14, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS operational_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  expense_name VARCHAR(100) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  notes TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id INT NOT NULL REFERENCES branches(id),
  product_id UUID NOT NULL REFERENCES products(id),
  old_stock NUMERIC(12, 2) NOT NULL,
  new_stock NUMERIC(12, 2) NOT NULL,
  difference NUMERIC(12, 2) NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_branch ON products(branch_id);
CREATE INDEX IF NOT EXISTS idx_transactions_branch_created ON transactions(branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_kasbon ON transactions(payment_status) WHERE payment_status = 'BELUM_LUNAS';
CREATE INDEX IF NOT EXISTS idx_expenses_branch_date ON operational_expenses(branch_id, expense_date DESC);

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE operational_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "family_auth_all_branches" ON branches FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_products" ON products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_stock_purchases" ON stock_purchases FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_shift_logs" ON shift_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_transactions" ON transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_transaction_details" ON transaction_details FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_operational_expenses" ON operational_expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_stock_adjustments" ON stock_adjustments FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

Buat `supabase/migrations/002_atomic_rpc_functions.sql`:
```sql
-- 1. Transaksi Kasir Toko & Eceran
CREATE OR REPLACE FUNCTION record_sale(
  p_branch_id INT,
  p_payment_method VARCHAR,
  p_items JSONB,
  p_customer_name VARCHAR DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_tx_id UUID;
  v_item JSONB;
  v_product RECORD;
  v_qty NUMERIC(12,2);
  v_sell_price NUMERIC(12,2);
  v_sub_rev NUMERIC(14,2);
  v_sub_profit NUMERIC(14,2);
  v_total_rev NUMERIC(14,2) := 0;
  v_total_profit NUMERIC(14,2) := 0;
  v_status VARCHAR(20);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: silakan login terlebih dahulu';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang belanja tidak boleh kosong';
  END IF;

  IF p_payment_method = 'KASBON' AND (p_customer_name IS NULL OR btrim(p_customer_name) = '') THEN
    RAISE EXCEPTION 'Nama pelanggan wajib diisi untuk transaksi KASBON';
  END IF;

  v_status := CASE WHEN p_payment_method = 'KASBON' THEN 'BELUM_LUNAS' ELSE 'LUNAS' END;

  INSERT INTO transactions (
    branch_id, total_revenue, total_profit, payment_method, payment_status,
    customer_name, paid_at, notes
  ) VALUES (
    p_branch_id, 0, 0, p_payment_method, v_status,
    NULLIF(btrim(p_customer_name), ''),
    CASE WHEN v_status = 'LUNAS' THEN NOW() ELSE NULL END,
    p_notes
  ) RETURNING id INTO v_tx_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := round((v_item->>'quantity')::NUMERIC, 2);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah barang harus lebih dari 0';
    END IF;

    SELECT * INTO v_product
    FROM products
    WHERE id = (v_item->>'product_id')::UUID AND branch_id = p_branch_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan pada cabang ini';
    END IF;

    v_sell_price := COALESCE(round((v_item->>'selling_price')::NUMERIC, 2), v_product.selling_price);
    v_sub_rev := round(v_qty * v_sell_price, 2);
    v_sub_profit := round(v_qty * (v_sell_price - v_product.current_cost_price), 2);

    INSERT INTO transaction_details (
      transaction_id, product_id, quantity, cost_price_at_sale,
      selling_price_at_sale, subtotal_revenue, subtotal_profit
    ) VALUES (
      v_tx_id, v_product.id, v_qty, v_product.current_cost_price,
      v_sell_price, v_sub_rev, v_sub_profit
    );

    UPDATE products
    SET stock = round(stock - v_qty, 2), updated_at = NOW()
    WHERE id = v_product.id;

    v_total_rev := v_total_rev + v_sub_rev;
    v_total_profit := v_total_profit + v_sub_profit;
  END LOOP;

  UPDATE transactions
  SET total_revenue = v_total_rev, total_profit = v_total_profit
  WHERE id = v_tx_id;

  RETURN v_tx_id;
END;
$$;

-- 2. Rekap Shift Totalizer Pertashop
CREATE OR REPLACE FUNCTION record_pertashop_shift(
  p_product_id UUID,
  p_meter_start NUMERIC,
  p_meter_end NUMERIC,
  p_qris_amount NUMERIC DEFAULT 0,
  p_transfer_amount NUMERIC DEFAULT 0,
  p_physical_cash_counted NUMERIC DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_kasbon_items JSONB DEFAULT '[]'::JSONB
) RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_shift_id UUID;
  v_product RECORD;
  v_total_liters NUMERIC(12,2);
  v_total_rev NUMERIC(14,2);
  v_total_profit NUMERIC(14,2);
  v_kasbon_item JSONB;
  v_k_name VARCHAR(100);
  v_k_amount NUMERIC(14,2);
  v_k_liters NUMERIC(12,2);
  v_k_profit NUMERIC(14,2);
  v_kasbon_total NUMERIC(14,2) := 0;
  v_kasbon_liters_sum NUMERIC(12,2) := 0;
  v_kasbon_profit_sum NUMERIC(14,2) := 0;
  v_cash_amount NUMERIC(14,2);
  v_paid_rev NUMERIC(14,2);
  v_paid_tx_id UUID;
  v_k_tx_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: silakan login terlebih dahulu';
  END IF;

  IF p_meter_end <= p_meter_start THEN
    RAISE EXCEPTION 'Meteran Akhir harus lebih besar dari Meteran Awal';
  END IF;

  SELECT * INTO v_product
  FROM products
  WHERE id = p_product_id AND branch_id = 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk BBM Pertashop tidak ditemukan';
  END IF;

  v_total_liters := round(p_meter_end - p_meter_start, 2);
  v_total_rev := round(v_total_liters * v_product.selling_price, 2);
  v_total_profit := round(v_total_liters * (v_product.selling_price - v_product.current_cost_price), 2);

  FOR v_kasbon_item IN SELECT * FROM jsonb_array_elements(p_kasbon_items)
  LOOP
    v_k_amount := round((v_kasbon_item->>'amount')::NUMERIC, 2);
    v_k_name := btrim(COALESCE(v_kasbon_item->>'customer_name', ''));
    IF v_k_amount > 0 THEN
      IF v_k_name = '' THEN
        RAISE EXCEPTION 'Nama peminjam kasbon pada shift wajib diisi';
      END IF;
      v_kasbon_total := v_kasbon_total + v_k_amount;
    END IF;
  END LOOP;

  IF (COALESCE(p_qris_amount, 0) + COALESCE(p_transfer_amount, 0) + v_kasbon_total) > v_total_rev THEN
    RAISE EXCEPTION 'Total QRIS + Transfer + Kasbon melebihi total penjualan shift';
  END IF;

  v_cash_amount := v_total_rev - COALESCE(p_qris_amount, 0) - COALESCE(p_transfer_amount, 0) - v_kasbon_total;

  INSERT INTO shift_logs (
    branch_id, product_id, meter_start, meter_end, total_liters,
    unit_cost_at_shift, selling_price_at_shift, total_revenue, total_profit,
    cash_amount, qris_amount, transfer_amount, kasbon_amount,
    physical_cash_counted, notes
  ) VALUES (
    1, v_product.id, round(p_meter_start, 2), round(p_meter_end, 2), v_total_liters,
    v_product.current_cost_price, v_product.selling_price, v_total_rev, v_total_profit,
    v_cash_amount, COALESCE(p_qris_amount, 0), COALESCE(p_transfer_amount, 0), v_kasbon_total,
    p_physical_cash_counted, p_notes
  ) RETURNING id INTO v_shift_id;

  -- Potong stok tangki Pertamax tepat satu kali
  UPDATE products
  SET stock = round(stock - v_total_liters, 2), updated_at = NOW()
  WHERE id = v_product.id;

  -- Buat entri transaksi terpisah untuk setiap kasbon agar bisa dilunasi satu per satu
  FOR v_kasbon_item IN SELECT * FROM jsonb_array_elements(p_kasbon_items)
  LOOP
    v_k_amount := round((v_kasbon_item->>'amount')::NUMERIC, 2);
    v_k_name := btrim(COALESCE(v_kasbon_item->>'customer_name', ''));
    IF v_k_amount > 0 THEN
      v_k_liters := GREATEST(round(v_k_amount / v_product.selling_price, 2), 0.01);
      v_k_profit := round((v_k_amount / v_product.selling_price) * (v_product.selling_price - v_product.current_cost_price), 2);

      INSERT INTO transactions (
        branch_id, shift_log_id, total_revenue, total_profit,
        payment_method, payment_status, customer_name, notes
      ) VALUES (
        1, v_shift_id, v_k_amount, v_k_profit,
        'KASBON', 'BELUM_LUNAS', v_k_name, 'Kasbon Shift Pertashop'
      ) RETURNING id INTO v_k_tx_id;

      INSERT INTO transaction_details (
        transaction_id, product_id, quantity, cost_price_at_sale,
        selling_price_at_sale, subtotal_revenue, subtotal_profit
      ) VALUES (
        v_k_tx_id, v_product.id, v_k_liters, v_product.current_cost_price,
        v_product.selling_price, v_k_amount, v_k_profit
      );

      v_kasbon_liters_sum := v_kasbon_liters_sum + v_k_liters;
      v_kasbon_profit_sum := v_kasbon_profit_sum + v_k_profit;
    END IF;
  END LOOP;

  -- Catat porsi penjualan lunas dari shift ini
  v_paid_rev := v_total_rev - v_kasbon_total;
  IF v_paid_rev > 0 THEN
    INSERT INTO transactions (
      branch_id, shift_log_id, total_revenue, total_profit,
      payment_method, payment_status, paid_at, notes
    ) VALUES (
      1, v_shift_id, v_paid_rev, (v_total_profit - v_kasbon_profit_sum),
      'SHIFT_REKAP', 'LUNAS', NOW(), COALESCE(p_notes, 'Rekap Shift Totalizer')
    ) RETURNING id INTO v_paid_tx_id;

    INSERT INTO transaction_details (
      transaction_id, product_id, quantity, cost_price_at_sale,
      selling_price_at_sale, subtotal_revenue, subtotal_profit
    ) VALUES (
      v_paid_tx_id, v_product.id, GREATEST(v_total_liters - v_kasbon_liters_sum, 0.01),
      v_product.current_cost_price, v_product.selling_price,
      v_paid_rev, (v_total_profit - v_kasbon_profit_sum)
    );
  END IF;

  RETURN v_shift_id;
END;
$$;

-- 3. Input Kulakan & Weighted Average HPP
CREATE OR REPLACE FUNCTION record_stock_purchase(
  p_product_id UUID,
  p_quantity NUMERIC,
  p_unit_cost_price NUMERIC,
  p_new_selling_price NUMERIC DEFAULT NULL,
  p_supplier_note TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_purchase_id UUID;
  v_product RECORD;
  v_new_cost NUMERIC(12,2);
  v_total_cost NUMERIC(14,2);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: silakan login terlebih dahulu';
  END IF;

  IF p_quantity <= 0 OR p_unit_cost_price < 0 THEN
    RAISE EXCEPTION 'Jumlah kulakan harus > 0 dan harga beli tidak boleh negatif';
  END IF;

  SELECT * INTO v_product FROM products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan';
  END IF;

  IF v_product.stock > 0 THEN
    v_new_cost := round(
      ((v_product.stock * v_product.current_cost_price) + (p_quantity * p_unit_cost_price))
      / (v_product.stock + p_quantity),
      2
    );
  ELSE
    v_new_cost := round(p_unit_cost_price, 2);
  END IF;

  v_total_cost := round(p_quantity * p_unit_cost_price, 2);

  INSERT INTO stock_purchases (
    branch_id, product_id, quantity, unit_cost_price, total_cost,
    previous_stock, new_weighted_cost, supplier_note
  ) VALUES (
    v_product.branch_id, v_product.id, round(p_quantity, 2), round(p_unit_cost_price, 2),
    v_total_cost, v_product.stock, v_new_cost, p_supplier_note
  ) RETURNING id INTO v_purchase_id;

  UPDATE products
  SET stock = round(stock + p_quantity, 2),
      current_cost_price = v_new_cost,
      selling_price = COALESCE(round(p_new_selling_price, 2), selling_price),
      updated_at = NOW()
  WHERE id = v_product.id;

  RETURN v_purchase_id;
END;
$$;

-- 4. Pelunasan Kasbon
CREATE OR REPLACE FUNCTION settle_kasbon(p_transaction_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak';
  END IF;

  UPDATE transactions
  SET payment_status = 'LUNAS', paid_at = NOW()
  WHERE id = p_transaction_id AND payment_status = 'BELUM_LUNAS';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi kasbon tidak ditemukan atau sudah lunas';
  END IF;
END;
$$;

-- 5. Koreksi Stok Fisik (Stock Opname)
CREATE OR REPLACE FUNCTION adjust_stock(
  p_product_id UUID,
  p_new_stock NUMERIC,
  p_reason TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_adj_id UUID;
  v_product RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'Alasan koreksi stok wajib diisi';
  END IF;

  SELECT * INTO v_product FROM products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan';
  END IF;

  INSERT INTO stock_adjustments (
    branch_id, product_id, old_stock, new_stock, difference, reason
  ) VALUES (
    v_product.branch_id, v_product.id, v_product.stock, round(p_new_stock, 2),
    round(p_new_stock - v_product.stock, 2), btrim(p_reason)
  ) RETURNING id INTO v_adj_id;

  UPDATE products
  SET stock = round(p_new_stock, 2), updated_at = NOW()
  WHERE id = v_product.id;

  RETURN v_adj_id;
END;
$$;

-- 6. Batalkan Transaksi Salah Input & Kembalikan Stok
CREATE OR REPLACE FUNCTION void_transaction(p_transaction_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_tx RECORD;
  v_detail RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak';
  END IF;

  SELECT * INTO v_tx FROM transactions WHERE id = p_transaction_id FOR UPDATE;
  IF NOT FOUND OR v_tx.payment_status = 'BATAL' THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan atau sudah dibatalkan';
  END IF;

  FOR v_detail IN SELECT * FROM transaction_details WHERE transaction_id = p_transaction_id
  LOOP
    UPDATE products
    SET stock = round(stock + v_detail.quantity, 2), updated_at = NOW()
    WHERE id = v_detail.product_id;
  END LOOP;

  UPDATE transactions
  SET payment_status = 'BATAL'
  WHERE id = p_transaction_id;
END;
$$;
```

Buat `supabase/seed.sql`:
```sql
INSERT INTO branches (id, name, description) VALUES
  (1, 'Pertashop', 'Unit BBM Resmi Pertamina (Pertamax)'),
  (2, 'Toko', 'Toko Umum, LPG/Galon, Oli, Sparepart & BBM Eceran')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (branch_id, name, category, unit, is_decimal, stock, current_cost_price, selling_price, min_stock_alert) VALUES
  (1, 'Pertamax', 'BBM_RESMI', 'Liter', true, 1500.00, 11800, 12500, 300),
  (2, 'Pertalite Eceran', 'BBM_ECERAN', 'Liter', true, 100.00, 10000, 12000, 20),
  (2, 'Solar Eceran', 'BBM_ECERAN', 'Liter', true, 150.00, 7200, 9000, 30),
  (2, 'Gas LPG 3kg (Isi)', 'LPG_GALON', 'Tabung', false, 25, 18000, 22000, 5),
  (2, 'Air Galon Isi Ulang', 'LPG_GALON', 'Galon', false, 20, 4000, 6000, 5),
  (2, 'Oli MPX2 0.8L', 'OLI', 'Botol', false, 12, 42000, 52000, 3);
```

Buat `src/types/database.ts` berisi tipe TypeScript untuk `BranchId` (`1 | 2`), `ProductCategory`, `PaymentMethod`, `PaymentStatus`, `Product`, `ShiftLog`, `Transaction`, `TransactionDetail`, `OperationalExpense`, `StockPurchase`, dan `StockAdjustment`.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/sql/migrations.test.ts`
Expected: PASS (3 tests passed)

**Step 5: Commit**

```bash
git add supabase src/types/database.ts tests/sql/migrations.test.ts
git commit -m "feat(db): add postgresql schema, rls policies, seed data, and 6 atomic rpcs"
```

---

### Task 3: Utilitas Perhitungan Keuangan, Konversi Liter/Rupiah, & Weighted Average (TDD)

**Files:**
- Create: `src/domain/calculations.ts`
- Test: `src/domain/calculations.test.ts`

**Step 1: Write the failing unit tests**

Buat `src/domain/calculations.test.ts`:
```ts
import {
  rupiahToLiters,
  litersToRupiah,
  calculateItemProfit,
  calculateWeightedAverageCost,
  calculatePertashopShiftPreview,
  formatRupiah,
} from './calculations';

describe('Domain Calculations', () => {
  it('mengonversi nominal Rupiah ke Liter 2 desimal secara akurat', () => {
    expect(rupiahToLiters(50000, 12950)).toBe(3.86);
    expect(rupiahToLiters(25000, 12500)).toBe(2);
    expect(rupiahToLiters(10000, 0)).toBe(0);
  });

  it('mengonversi Liter ke nominal Rupiah bulat', () => {
    expect(litersToRupiah(1.5, 12000)).toBe(18000);
  });

  it('menghitung profit item dari selisih harga jual dan HPP terkunci', () => {
    expect(calculateItemProfit(12000, 10000, 2.5)).toBe(5000);
  });

  it('menghitung HPP Weighted Average saat stok lama positif maupun <= 0', () => {
    // (10 * 40000 + 10 * 44000) / 20 = 42000
    expect(calculateWeightedAverageCost(10, 40000, 10, 44000)).toBe(42000);
    // Jika stok lama habis atau minus, langsung pakai harga kulakan terbaru
    expect(calculateWeightedAverageCost(0, 40000, 10, 45000)).toBe(45000);
    expect(calculateWeightedAverageCost(-2, 40000, 10, 45000)).toBe(45000);
  });

  it('menghitung preview shift totalizer Pertashop termasuk sisa uang tunai laci & deteksi lonjakan liter', () => {
    const preview = calculatePertashopShiftPreview({
      meterStart: 1000,
      meterEnd: 1100,
      sellingPrice: 12500,
      costPrice: 11800,
      qrisAmount: 150000,
      transferAmount: 100000,
      kasbonTotal: 50000,
    });

    expect(preview.isValid).toBe(true);
    expect(preview.totalLiters).toBe(100);
    expect(preview.totalRevenue).toBe(1250000);
    expect(preview.totalProfit).toBe(70000);
    expect(preview.expectedCash).toBe(950000);
    expect(preview.isUnusualSpike).toBe(false);
  });

  it('menandai lonjakan liter tidak wajar (> 2000 Liter) sebagai peringatan salah ketik', () => {
    const spike = calculatePertashopShiftPreview({
      meterStart: 100,
      meterEnd: 5100,
      sellingPrice: 12500,
      costPrice: 11800,
      qrisAmount: 0,
      transferAmount: 0,
      kasbonTotal: 0,
    });
    expect(spike.isUnusualSpike).toBe(true);
  });

  it('memformat angka ke mata uang Rupiah yang mudah dibaca orang tua', () => {
    expect(formatRupiah(1250000)).toMatch(/Rp\s?1\.250\.000/);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/calculations.test.ts`
Expected: FAIL — `Cannot find module './calculations'`

**Step 3: Write minimal implementation**

Buat `src/domain/calculations.ts`:
```ts
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function rupiahToLiters(amountRp: number, pricePerLiter: number): number {
  if (pricePerLiter <= 0 || amountRp <= 0) return 0;
  return round2(amountRp / pricePerLiter);
}

export function litersToRupiah(liters: number, pricePerLiter: number): number {
  if (liters <= 0 || pricePerLiter <= 0) return 0;
  return Math.round(liters * pricePerLiter);
}

export function calculateItemProfit(
  sellingPrice: number,
  costPrice: number,
  quantity: number,
): number {
  return round2((sellingPrice - costPrice) * quantity);
}

export function calculateWeightedAverageCost(
  oldStock: number,
  oldCost: number,
  addedQty: number,
  newUnitCost: number,
): number {
  if (addedQty <= 0) return round2(oldCost);
  if (oldStock <= 0) return round2(newUnitCost);
  return round2((oldStock * oldCost + addedQty * newUnitCost) / (oldStock + addedQty));
}

export interface ShiftPreviewInput {
  meterStart: number;
  meterEnd: number;
  sellingPrice: number;
  costPrice: number;
  qrisAmount: number;
  transferAmount: number;
  kasbonTotal: number;
}

export function calculatePertashopShiftPreview(input: ShiftPreviewInput) {
  const totalLiters = round2(input.meterEnd - input.meterStart);
  if (totalLiters <= 0) {
    return {
      isValid: false,
      error: 'Meteran Akhir harus lebih besar dari Meteran Awal.',
      totalLiters: 0,
      totalRevenue: 0,
      totalProfit: 0,
      expectedCash: 0,
      isUnusualSpike: false,
    };
  }

  const totalRevenue = Math.round(totalLiters * input.sellingPrice);
  const totalProfit = round2(totalLiters * (input.sellingPrice - input.costPrice));
  const nonCash = input.qrisAmount + input.transferAmount + input.kasbonTotal;
  const expectedCash = totalRevenue - nonCash;

  if (expectedCash < 0) {
    return {
      isValid: false,
      error: 'Total QRIS + Transfer + Kasbon melebihi total penjualan shift.',
      totalLiters,
      totalRevenue,
      totalProfit,
      expectedCash,
      isUnusualSpike: totalLiters > 2000,
    };
  }

  return {
    isValid: true,
    error: null,
    totalLiters,
    totalRevenue,
    totalProfit,
    expectedCash,
    isUnusualSpike: totalLiters > 2000,
  };
}

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return idrFormatter.format(Math.round(amount));
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- src/domain/calculations.test.ts`
Expected: PASS (7 tests passed)

**Step 5: Commit**

```bash
git add src/domain/calculations.ts src/domain/calculations.test.ts
git commit -m "feat(domain): add fuel, weighted average cost, and shift calculations with tests"
```

---

### Task 4: Agregasi Laporan Keuangan 3 Tab & Generator CSV/Excel (TDD)

**Files:**
- Create: `src/domain/reports.ts`
- Test: `src/domain/reports.test.ts`

**Step 1: Write the failing tests**

Buat `src/domain/reports.test.ts`:
```ts
import { buildFinancialSummary, transactionsToCsv } from './reports';

describe('Financial Summary & CSV Export', () => {
  const sampleTransactions = [
    {
      id: 't1',
      branch_id: 1 as const,
      total_revenue: 1250000,
      total_profit: 70000,
      payment_method: 'SHIFT_REKAP',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: '2026-12-04T10:00:00Z',
      details: [{ category: 'BBM_RESMI', subtotal_revenue: 1250000, subtotal_profit: 70000 }],
    },
    {
      id: 't2',
      branch_id: 2 as const,
      total_revenue: 74000,
      total_profit: 14000,
      payment_method: 'KASBON',
      payment_status: 'BELUM_LUNAS' as const,
      customer_name: 'Pak Budi',
      created_at: '2026-12-04T11:00:00Z',
      details: [
        { category: 'BBM_ECERAN', subtotal_revenue: 24000, subtotal_profit: 4000 },
        { category: 'OLI', subtotal_revenue: 50000, subtotal_profit: 10000 },
      ],
    },
    {
      id: 't3-void',
      branch_id: 2 as const,
      total_revenue: 999000,
      total_profit: 99000,
      payment_method: 'TUNAI',
      payment_status: 'BATAL' as const,
      customer_name: null,
      created_at: '2026-12-04T12:00:00Z',
      details: [],
    },
  ];

  const sampleExpenses = [
    { id: 'e1', branch_id: 1 as const, expense_name: 'Listrik Pertashop', amount: 20000 },
    { id: 'e2', branch_id: 2 as const, expense_name: 'Plastik Toko', amount: 4000 },
  ];

  it('memisahkan omzet, HPP, biaya operasional, untung bersih, dan kasbon secara tepat per tab', () => {
    const summary = buildFinancialSummary(sampleTransactions, sampleExpenses);

    // Pertashop: Omzet 1.250.000, Gross Profit 70.000, Biaya 20.000 -> Untung Bersih 50.000
    expect(summary.pertashop.revenue).toBe(1250000);
    expect(summary.pertashop.cogs).toBe(1180000);
    expect(summary.pertashop.expenses).toBe(20000);
    expect(summary.pertashop.netProfit).toBe(50000);

    // Toko: Omzet 74.000 (BBM Eceran 24.000 + Barang Toko 50.000), Gross 14.000, Biaya 4.000 -> Bersih 10.000
    expect(summary.toko.revenue).toBe(74000);
    expect(summary.toko.bbmEceranRevenue).toBe(24000);
    expect(summary.toko.retailGoodsRevenue).toBe(50000);
    expect(summary.toko.unpaidKasbon).toBe(74000);
    expect(summary.toko.netProfit).toBe(10000);

    // Gabungan mengabaikan transaksi BATAL
    expect(summary.combined.revenue).toBe(1324000);
    expect(summary.combined.netProfit).toBe(60000);
    expect(summary.combined.cashReceived).toBe(1250000);
    expect(summary.combined.unpaidKasbon).toBe(74000);
  });

  it('menghasilkan string CSV ber-BOM UTF-8 siap buka di Microsoft Excel', () => {
    const csv = transactionsToCsv(sampleTransactions);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Pak Budi');
    expect(csv).not.toContain('t3-void');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/reports.test.ts`
Expected: FAIL — `Cannot find module './reports'`

**Step 3: Write minimal implementation**

Buat `src/domain/reports.ts`:
```ts
export interface ReportTransactionItem {
  category: string;
  subtotal_revenue: number;
  subtotal_profit: number;
}

export interface ReportTransaction {
  id: string;
  branch_id: 1 | 2;
  total_revenue: number;
  total_profit: number;
  payment_method: string;
  payment_status: 'LUNAS' | 'BELUM_LUNAS' | 'BATAL';
  customer_name: string | null;
  created_at: string;
  details: ReportTransactionItem[];
}

export interface ReportExpense {
  id: string;
  branch_id: 1 | 2;
  expense_name: string;
  amount: number;
}

export interface BranchMetrics {
  revenue: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  cashReceived: number;
  unpaidKasbon: number;
  bbmEceranRevenue: number;
  retailGoodsRevenue: number;
}

function emptyMetrics(): BranchMetrics {
  return {
    revenue: 0,
    cogs: 0,
    grossProfit: 0,
    expenses: 0,
    netProfit: 0,
    cashReceived: 0,
    unpaidKasbon: 0,
    bbmEceranRevenue: 0,
    retailGoodsRevenue: 0,
  };
}

export function buildFinancialSummary(
  transactions: ReportTransaction[],
  expenses: ReportExpense[],
) {
  const pertashop = emptyMetrics();
  const toko = emptyMetrics();

  for (const tx of transactions) {
    if (tx.payment_status === 'BATAL') continue;
    const target = tx.branch_id === 1 ? pertashop : toko;
    target.revenue += tx.total_revenue;
    target.grossProfit += tx.total_profit;
    target.cogs += tx.total_revenue - tx.total_profit;

    if (tx.payment_status === 'LUNAS') {
      target.cashReceived += tx.total_revenue;
    } else if (tx.payment_status === 'BELUM_LUNAS') {
      target.unpaidKasbon += tx.total_revenue;
    }

    if (tx.branch_id === 2) {
      for (const d of tx.details) {
        if (d.category === 'BBM_ECERAN') {
          target.bbmEceranRevenue += d.subtotal_revenue;
        } else {
          target.retailGoodsRevenue += d.subtotal_revenue;
        }
      }
    }
  }

  for (const exp of expenses) {
    const target = exp.branch_id === 1 ? pertashop : toko;
    target.expenses += exp.amount;
  }

  pertashop.netProfit = pertashop.grossProfit - pertashop.expenses;
  toko.netProfit = toko.grossProfit - toko.expenses;

  const combined: BranchMetrics = {
    revenue: pertashop.revenue + toko.revenue,
    cogs: pertashop.cogs + toko.cogs,
    grossProfit: pertashop.grossProfit + toko.grossProfit,
    expenses: pertashop.expenses + toko.expenses,
    netProfit: pertashop.netProfit + toko.netProfit,
    cashReceived: pertashop.cashReceived + toko.cashReceived,
    unpaidKasbon: pertashop.unpaidKasbon + toko.unpaidKasbon,
    bbmEceranRevenue: toko.bbmEceranRevenue,
    retailGoodsRevenue: toko.retailGoodsRevenue,
  };

  return { pertashop, toko, combined };
}

export function transactionsToCsv(transactions: ReportTransaction[]): string {
  const header = [
    'Waktu',
    'Unit Usaha',
    'Metode Bayar',
    'Status',
    'Pelanggan',
    'Uang Masuk (Omzet)',
    'Modal HPP',
    'Untung Kotor',
  ];

  const rows = transactions
    .filter((tx) => tx.payment_status !== 'BATAL')
    .map((tx) => [
      new Date(tx.created_at).toLocaleString('id-ID'),
      tx.branch_id === 1 ? 'Pertashop' : 'Toko',
      tx.payment_method,
      tx.payment_status,
      tx.customer_name ?? '-',
      tx.total_revenue,
      tx.total_revenue - tx.total_profit,
      tx.total_profit,
    ]);

  const lines = [header, ...rows].map((cols) =>
    cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'),
  );

  return '\uFEFF' + lines.join('\r\n');
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- src/domain/reports.test.ts`
Expected: PASS (2 tests passed)

**Step 5: Commit**

```bash
git add src/domain/reports.ts src/domain/reports.test.ts
git commit -m "feat(domain): add 3-tab financial report aggregation and excel csv exporter"
```

---

### Task 5: Klien Supabase, Service Layer Bahasa Indonesia, & Halaman Login Keluarga (TDD)

**Files:**
- Create: `src/lib/supabase.ts`
- Create: `src/services/businessService.ts`
- Create: `src/contexts/AuthContext.tsx`
- Create: `src/components/auth/LoginPage.tsx`
- Test: `src/components/auth/LoginPage.test.tsx`

**Step 1: Write the failing test for LoginPage**

Buat `src/components/auth/LoginPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  it('mengirim email & password saat tombol Masuk ditekan dan mengunci tombol selama loading', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn().mockResolvedValue({ error: null });

    render(<LoginPage onSignIn={onSignIn} />);

    await user.type(screen.getByLabelText(/Email Keluarga/i), 'ortu@toko.id');
    await user.type(screen.getByLabelText(/Kata Sandi/i), 'rahasia123');
    await user.click(screen.getByRole('button', { name: /Masuk Aplikasi/i }));

    expect(onSignIn).toHaveBeenCalledWith('ortu@toko.id', 'rahasia123');
  });

  it('menampilkan pesan error jelas jika email atau kata sandi salah', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn().mockResolvedValue({ error: 'Email atau kata sandi salah.' });

    render(<LoginPage onSignIn={onSignIn} />);

    await user.type(screen.getByLabelText(/Email Keluarga/i), 'ortu@toko.id');
    await user.type(screen.getByLabelText(/Kata Sandi/i), 'salah');
    await user.click(screen.getByRole('button', { name: /Masuk Aplikasi/i }));

    expect(await screen.findByText(/Email atau kata sandi salah/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/components/auth/LoginPage.test.tsx`
Expected: FAIL — `Cannot find module './LoginPage'`

**Step 3: Write Supabase client, service layer, AuthContext, and LoginPage**

Buat `src/lib/supabase.ts`:
```ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
```

Buat `src/services/businessService.ts` yang membungkus pemanggilan tabel & 6 RPC (`record_sale`, `record_pertashop_shift`, `record_stock_purchase`, `settle_kasbon`, `adjust_stock`, `void_transaction`) serta menerjemahkan error jaringan menjadi `"Koneksi internet terganggu, isian Anda masih aman. Silakan tekan Simpan sekali lagi."`.

Buat `src/contexts/AuthContext.tsx` yang menyediakan `{ session, loading, signIn, signOut }`.

Buat `src/components/auth/LoginPage.tsx`:
```tsx
import { useState, FormEvent } from 'react';
import { Eye, EyeOff, Fuel } from 'lucide-react';

interface LoginPageProps {
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
}

export function LoginPage({ onSignIn }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    const { error } = await onSignIn(email.trim(), password);
    if (error) setErrorMsg(error);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg border border-slate-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-blue-700 text-white">
            <Fuel className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Usaha Keluarga</h1>
            <p className="text-base text-slate-600">Pertashop & Toko Umum</p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 border-2 border-red-500 p-4 text-red-900 font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-lg font-semibold text-slate-800 mb-2">
              Email Keluarga
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 text-lg focus:border-blue-700 focus:outline-none"
              placeholder="contoh@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-lg font-semibold text-slate-800 mb-2">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 pr-14 text-lg focus:border-blue-700 focus:outline-none"
                placeholder="Masukkan kata sandi"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-600"
              >
                {showPassword ? <EyeOff className="w-6 h-6" /> : <Eye className="w-6 h-6" />}
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600">
            Sesi login otomatis tersimpan di HP ini sehingga tidak perlu masuk berulang kali.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[56px] rounded-xl bg-blue-700 text-white text-xl font-bold hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting ? 'Sedang Masuk...' : 'Masuk Aplikasi'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- src/components/auth/LoginPage.test.tsx`
Expected: PASS (2 tests passed)

**Step 5: Commit**

```bash
git add src/lib/supabase.ts src/services/businessService.ts src/contexts/AuthContext.tsx src/components/auth
git commit -m "feat(auth): add supabase client, service layer, and parent-friendly login page"
```

---

### Task 6: AppShell Mobile-First & Navigasi Bawah 5 Menu Ramah Orang Tua (TDD)

**Files:**
- Create: `src/components/layout/AppShell.tsx`
- Test: `src/components/layout/AppShell.test.tsx`

**Step 1: Write the failing test**

Buat `src/components/layout/AppShell.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell, NavTab } from './AppShell';

describe('AppShell Navigation', () => {
  it('menampilkan 5 menu bawah dan berpindah tab saat diklik', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();

    render(
      <AppShell activeTab="pertashop" onTabChange={onTabChange} onSignOut={vi.fn()}>
        <div>Konten Aktif</div>
      </AppShell>,
    );

    expect(screen.getByRole('button', { name: /Pertashop/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kasir Toko/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Stok/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kasbon & Biaya/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Laporan/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kasir Toko/i }));
    expect(onTabChange).toHaveBeenCalledWith('toko' satisfies NavTab);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/components/layout/AppShell.test.tsx`
Expected: FAIL — `Cannot find module './AppShell'`

**Step 3: Write minimal implementation**

Buat `src/components/layout/AppShell.tsx`:
```tsx
import { ReactNode } from 'react';
import { Fuel, Store, Package, Wallet, BarChart3, LogOut } from 'lucide-react';

export type NavTab = 'pertashop' | 'toko' | 'stok' | 'kasbon' | 'laporan';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Fuel; activeClass: string }[] = [
  { id: 'pertashop', label: 'Pertashop', icon: Fuel, activeClass: 'text-blue-700 bg-blue-50 border-t-4 border-blue-700' },
  { id: 'toko', label: 'Kasir Toko', icon: Store, activeClass: 'text-emerald-700 bg-emerald-50 border-t-4 border-emerald-700' },
  { id: 'stok', label: 'Stok', icon: Package, activeClass: 'text-slate-900 bg-slate-100 border-t-4 border-slate-800' },
  { id: 'kasbon', label: 'Kasbon & Biaya', icon: Wallet, activeClass: 'text-amber-800 bg-amber-50 border-t-4 border-amber-600' },
  { id: 'laporan', label: 'Laporan', icon: BarChart3, activeClass: 'text-indigo-700 bg-indigo-50 border-t-4 border-indigo-700' },
];

export function AppShell({ activeTab, onTabChange, onSignOut, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Usaha Keluarga</h1>
          <p className="text-sm font-medium text-slate-600">
            {activeTab === 'pertashop' ? 'Unit Pertashop (BBM Resmi)' : 'Pertashop & Toko Umum'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold flex items-center gap-2 hover:bg-slate-100"
        >
          <LogOut className="w-5 h-5" />
          <span>Keluar</span>
        </button>
      </header>

      <main className="max-w-3xl mx-auto p-4">{children}</main>

      <nav
        aria-label="Menu Utama"
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-slate-200 grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`min-h-[64px] flex flex-col items-center justify-center gap-1 px-1 text-xs sm:text-sm font-bold transition-colors ${
                isActive ? item.activeClass : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-6 h-6 shrink-0" />
              <span className="leading-tight text-center">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- src/components/layout/AppShell.test.tsx`
Expected: PASS (1 test passed)

**Step 5: Commit**

```bash
git add src/components/layout
git commit -m "feat(ui): add mobile-first AppShell with 5 high-contrast bottom navigation tabs"
```

---

### Task 7: Modul Pertashop — Rekap Shift Totalizer Utama + Input Eceran Opsional (TDD)

**Files:**
- Create: `src/features/pertashop/PertashopPage.tsx`
- Test: `src/features/pertashop/PertashopPage.test.tsx`

**Step 1: Write the failing component tests**

Buat `src/features/pertashop/PertashopPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PertashopPage } from './PertashopPage';

const pertamaxProduct = {
  id: 'prod-pertamax',
  branch_id: 1 as const,
  name: 'Pertamax',
  category: 'BBM_RESMI',
  unit: 'Liter',
  is_decimal: true,
  stock: 1500,
  current_cost_price: 11800,
  selling_price: 12500,
  min_stock_alert: 300,
  is_active: true,
};

describe('PertashopPage', () => {
  it('mengisi Meteran Awal otomatis dari shift sebelumnya, menghitung uang tunai laci, dan menyimpan shift', async () => {
    const user = userEvent.setup();
    const onSubmitShift = vi.fn().mockResolvedValue({ error: null });

    render(
      <PertashopPage
        product={pertamaxProduct}
        lastMeterEnd={1200}
        onSubmitShift={onSubmitShift}
        onSubmitQuickSale={vi.fn()}
      />,
    );

    const meterStartInput = screen.getByLabelText(/Meteran Awal/i) as HTMLInputElement;
    expect(meterStartInput.value).toBe('1200');

    await user.type(screen.getByLabelText(/Meteran Akhir/i), '1300');
    await user.clear(screen.getByLabelText(/Uang Masuk QRIS/i));
    await user.type(screen.getByLabelText(/Uang Masuk QRIS/i), '250000');

    // 100 Liter * Rp12.500 = Rp1.250.000; dikurangi QRIS Rp250.000 -> Tunai Laci Rp1.000.000
    expect(screen.getByText(/100 Liter/i)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?1\.000\.000/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan Rekap Shift/i }));
    expect(onSubmitShift).toHaveBeenCalledTimes(1);
  });

  it('menolak simpan jika Meteran Akhir <= Meteran Awal dan mempertahankan isian jika gagal jaringan', async () => {
    const user = userEvent.setup();
    const onSubmitShift = vi.fn().mockResolvedValue({
      error: 'Koneksi internet terganggu, silakan tekan Simpan sekali lagi.',
    });

    render(
      <PertashopPage
        product={pertamaxProduct}
        lastMeterEnd={1200}
        onSubmitShift={onSubmitShift}
        onSubmitQuickSale={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/Meteran Akhir/i), '1190');
    expect(screen.getByRole('button', { name: /Simpan Rekap Shift/i })).toBeDisabled();

    await user.clear(screen.getByLabelText(/Meteran Akhir/i));
    await user.type(screen.getByLabelText(/Meteran Akhir/i), '1210');
    await user.click(screen.getByRole('button', { name: /Simpan Rekap Shift/i }));

    expect(await screen.findByText(/Koneksi internet terganggu/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Meteran Akhir/i) as HTMLInputElement).value).toBe('1210');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/pertashop/PertashopPage.test.tsx`
Expected: FAIL — `Cannot find module './PertashopPage'`

**Step 3: Write minimal implementation**

Buat `src/features/pertashop/PertashopPage.tsx` yang memuat:
1. Sub-mode switcher di bagian atas: **"Rekap Shift Totalizer (Utama)"** vs **"Input Eceran Cepat (Opsional)"**.
2. Kartu info stok tangki Pertamax aktif + harga jual per liter.
3. Input angka besar `Meteran Awal` (default `lastMeterEnd`) dan `Meteran Akhir`, input `Uang Masuk QRIS`, `Uang Masuk Transfer`, daftar dinamis `Kasbon Shift Ini` (`+ Tambah Peminjam Kasbon`: nama & nominal), serta `Catatan`.
4. Panel ringkasan mencolok: **Total Liter Keluar**, **Total Uang Masuk (Omzet)**, dan **Uang Tunai Wajib Ada di Laci** (`expectedCash`), ditambah peringatan kuning konfirmasi bila `isUnusualSpike` (`> 2000 Liter`).
5. Pada tab sekunder **Input Eceran Cepat**, tombol nominal cepat (`Rp15.000`, `Rp20.000`, `Rp50.000`, `Rp100.000`) otomatis menghitung liter (`rupiahToLiters`) dan memanggil `onSubmitQuickSale`.

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/pertashop/PertashopPage.test.tsx`
Expected: PASS (2 tests passed)

**Step 5: Commit**

```bash
git add src/features/pertashop
git commit -m "feat(pertashop): add totalizer shift form with kasbon split and optional quick sale"
```

---

### Task 8: Modul Kasir Toko & BBM Eceran — Keranjang Campuran, Konversi Rp ⇄ Liter, & Ubah Harga (TDD)

**Files:**
- Create: `src/features/toko/TokoPosPage.tsx`
- Test: `src/features/toko/TokoPosPage.test.tsx`

**Step 1: Write the failing component tests**

Buat `src/features/toko/TokoPosPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TokoPosPage } from './TokoPosPage';

const storeProducts = [
  {
    id: 'p-solar',
    branch_id: 2 as const,
    name: 'Solar Eceran',
    category: 'BBM_ECERAN',
    unit: 'Liter',
    is_decimal: true,
    stock: 100,
    current_cost_price: 7200,
    selling_price: 10000,
    min_stock_alert: 20,
    is_active: true,
  },
  {
    id: 'p-oli',
    branch_id: 2 as const,
    name: 'Oli MPX2',
    category: 'OLI',
    unit: 'Botol',
    is_decimal: false,
    stock: 0,
    current_cost_price: 42000,
    selling_price: 52000,
    min_stock_alert: 3,
    is_active: true,
  },
];

describe('TokoPosPage', () => {
  it('mendukung belanja campuran BBM desimal (via nominal Rupiah) + barang satuan, ubah harga tawar, dan validasi nama kasbon', async () => {
    const user = userEvent.setup();
    const onCheckout = vi.fn().mockResolvedValue({ error: null });

    render(<TokoPosPage products={storeProducts} onCheckout={onCheckout} />);

    // Tambah Solar Eceran Rp25.000 -> otomatis 2.5 Liter
    await user.click(screen.getByRole('button', { name: /Pilih Solar Eceran/i }));
    await user.type(screen.getByLabelText(/Masukkan Nominal Rupiah/i), '25000');
    await user.click(screen.getByRole('button', { name: /Masukkan Keranjang/i }));

    // Tambah Oli MPX2 (stok 0 tetap muncul peringatan kuning tanpa memblokir)
    await user.click(screen.getByRole('button', { name: /Tambah Oli MPX2/i }));
    expect(screen.getByText(/Stok tercatat habis/i)).toBeInTheDocument();

    // Pilih metode bayar KASBON -> wajib isi nama pelanggan
    await user.click(screen.getByRole('button', { name: /KASBON/i }));
    expect(screen.getByRole('button', { name: /Simpan Transaksi/i })).toBeDisabled();

    await user.type(screen.getByLabelText(/Nama Pelanggan Kasbon/i), 'Pak RT');
    await user.click(screen.getByRole('button', { name: /Simpan Transaksi/i }));

    expect(onCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'KASBON',
        customerName: 'Pak RT',
      }),
    );
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/toko/TokoPosPage.test.tsx`
Expected: FAIL — `Cannot find module './TokoPosPage'`

**Step 3: Write minimal implementation**

Buat `src/features/toko/TokoPosPage.tsx` dengan fitur:
- Pencarian instan + tombol filter kategori (`Semua`, `BBM Eceran`, `LPG/Galon`, `Oli`, `Sparepart`, `Alat Tani`).
- Untuk produk `is_decimal = true`, klik barang membuka panel kalkulator dua arah (**Ketik Nominal Rupiah** ⇄ **Ketik Jumlah Liter**).
- Untuk produk satuan (`is_decimal = false`), tombol `+ Tambah` langsung memasukkan `1` item ke keranjang dengan stepper `+`/`-` besar.
- Tombol **"Ubah Harga"** pada tiap baris keranjang jika pembeli menawar harga.
- Peringatan kuning ramah jika ada item keranjang yang stok sistemnya `<= 0` (*"Stok tercatat habis, transaksi tetap bisa disimpan"*).
- Pilihan metode bayar (`TUNAI`, `QRIS`, `TRANSFER`, `KASBON`) + input wajib `Nama Pelanggan Kasbon` saat `KASBON` aktif + kunci tombol anti-dobel klik.

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/toko/TokoPosPage.test.tsx`
Expected: PASS (1 test passed)

**Step 5: Commit**

```bash
git add src/features/toko
git commit -m "feat(toko): add retail and eceran fuel POS with mixed cart, price override, and kasbon validation"
```

---

### Task 9: Modul Stok, Kulakan (*Weighted Average* HPP), & Koreksi Stok Fisik (TDD)

**Files:**
- Create: `src/features/stok/StokPage.tsx`
- Test: `src/features/stok/StokPage.test.tsx`

**Step 1: Write the failing component tests**

Buat `src/features/stok/StokPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StokPage } from './StokPage';

const sampleProducts = [
  {
    id: 'p1',
    branch_id: 2 as const,
    name: 'Gas LPG 3kg (Isi)',
    category: 'LPG_GALON',
    unit: 'Tabung',
    is_decimal: false,
    stock: 3,
    current_cost_price: 18000,
    selling_price: 22000,
    min_stock_alert: 5,
    is_active: true,
  },
];

describe('StokPage', () => {
  it('menampilkan indikator Merah saat stok menipis dan menghitung preview HPP rata-rata saat kulakan', async () => {
    const user = userEvent.setup();
    const onPurchase = vi.fn().mockResolvedValue({ error: null });

    render(
      <StokPage
        products={sampleProducts}
        onPurchaseStock={onPurchase}
        onSaveProduct={vi.fn()}
        onAdjustStock={vi.fn()}
      />,
    );

    expect(screen.getByText(/Stok Menipis/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kulakan Masuk Gas LPG 3kg/i }));
    await user.type(screen.getByLabelText(/Jumlah Masuk/i), '7');
    await user.type(screen.getByLabelText(/Harga Beli Satuan Baru/i), '19000');

    // (3 * 18000 + 7 * 19000) / 10 = (54000 + 133000) / 10 = 18700
    expect(screen.getByText(/Rp\s?18\.700/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan Kulakan/i }));
    expect(onPurchase).toHaveBeenCalledTimes(1);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/stok/StokPage.test.tsx`
Expected: FAIL — `Cannot find module './StokPage'`

**Step 3: Write minimal implementation**

Buat `src/features/stok/StokPage.tsx` dengan:
- Filter tab cabang (`Semua`, `Pertashop`, `Toko`) + tombol **"+ Tambah Barang Baru"**.
- Kartu barang besar berindikator **Hijau ("Stok Aman")** atau **Merah ("Stok Menipis")** jika `stock <= min_stock_alert`.
- Modal **"+ Kulakan Masuk"** yang langsung menampilkan estimasi `Modal Rata-rata Baru` (`calculateWeightedAverageCost`) serta opsi mengubah `Harga Jual` jika harga pasar naik.
- Modal **"Koreksi Stok Fisik"** (input stok nyata di tangki/rak + alasan, misal *"Penyusutan BBM"*).

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/stok/StokPage.test.tsx`
Expected: PASS (1 test passed)

**Step 5: Commit**

```bash
git add src/features/stok
git commit -m "feat(stok): add inventory list, weighted-average purchase modal, and physical stock adjustment"
```

---

### Task 10: Modul Kasbon (1-Klik Tandai Lunas) & Pengeluaran Operasional (TDD)

**Files:**
- Create: `src/features/kasbon-biaya/KasbonBiayaPage.tsx`
- Test: `src/features/kasbon-biaya/KasbonBiayaPage.test.tsx`

**Step 1: Write the failing tests**

Buat `src/features/kasbon-biaya/KasbonBiayaPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KasbonBiayaPage } from './KasbonBiayaPage';

describe('KasbonBiayaPage', () => {
  it('menampilkan daftar kasbon belum lunas dan memanggil onSettleKasbon saat dikonfirmasi lunas', async () => {
    const user = userEvent.setup();
    const onSettle = vi.fn().mockResolvedValue({ error: null });

    render(
      <KasbonBiayaPage
        unpaidKasbon={[
          {
            id: 'tx-k1',
            branch_id: 2,
            customer_name: 'Pak Budi',
            total_revenue: 60000,
            created_at: '2026-12-04T09:00:00Z',
            notes: 'Solar 5L',
          },
        ]}
        expenses={[]}
        onSettleKasbon={onSettle}
        onAddExpense={vi.fn()}
      />,
    );

    expect(screen.getByText('Pak Budi')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tandai Lunas Pak Budi/i }));
    await user.click(screen.getByRole('button', { name: /Ya, Sudah Dibayar/i }));

    expect(onSettle).toHaveBeenCalledWith('tx-k1');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/kasbon-biaya/KasbonBiayaPage.test.tsx`
Expected: FAIL — `Cannot find module './KasbonBiayaPage'`

**Step 3: Write minimal implementation**

Buat `src/features/kasbon-biaya/KasbonBiayaPage.tsx` yang memiliki 2 tab jelas:
1. **Tab Kasbon Belum Dibayar:** Menampilkan total piutang berjalan, kotak cari nama pelanggan, daftar peminjam lengkap dengan lencana cabang (`Pertashop` / `Toko`), dan tombol **"Tandai Lunas"** dengan konfirmasi 1 klik.
2. **Tab Pengeluaran Usaha:** Pilihan unit usaha (`Pertashop` / `Toko`), tombol isian cepat (*Listrik, Gaji Operator, Uang Makan, Plastik*), nominal Rupiah, dan riwayat pengeluaran terbaru.

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/kasbon-biaya/KasbonBiayaPage.test.tsx`
Expected: PASS (1 test passed)

**Step 5: Commit**

```bash
git add src/features/kasbon-biaya
git commit -m "feat(kasbon-biaya): add 1-click kasbon settlement and branch operational expense tracker"
```

---

### Task 11: Modul Laporan 3 Tab, Batal Transaksi Salah Input, & Unduh Excel/CSV (TDD)

**Files:**
- Create: `src/features/laporan/LaporanPage.tsx`
- Test: `src/features/laporan/LaporanPage.test.tsx`

**Step 1: Write the failing tests**

Buat `src/features/laporan/LaporanPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LaporanPage } from './LaporanPage';

describe('LaporanPage', () => {
  const sampleTxs = [
    {
      id: 'tx-1',
      branch_id: 1 as const,
      total_revenue: 500000,
      total_profit: 35000,
      payment_method: 'SHIFT_REKAP',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: '2026-12-04T08:00:00Z',
      details: [{ category: 'BBM_RESMI', subtotal_revenue: 500000, subtotal_profit: 35000 }],
    },
    {
      id: 'tx-2',
      branch_id: 2 as const,
      total_revenue: 100000,
      total_profit: 20000,
      payment_method: 'TUNAI',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: '2026-12-04T09:00:00Z',
      details: [{ category: 'OLI', subtotal_revenue: 100000, subtotal_profit: 20000 }],
    },
  ];

  it('menampilkan Untung Bersih terpisah per tab Pertashop, Toko, dan Gabungan serta fitur Batalkan Transaksi', async () => {
    const user = userEvent.setup();
    const onVoid = vi.fn().mockResolvedValue({ error: null });

    render(
      <LaporanPage
        transactions={sampleTxs}
        expenses={[{ id: 'e1', branch_id: 1, expense_name: 'Listrik', amount: 5000 }]}
        datePreset="today"
        onDatePresetChange={vi.fn()}
        onVoidTransaction={onVoid}
      />,
    );

    // Default tab Gabungan: Gross 55.000 - Biaya 5.000 = Untung Bersih Rp50.000
    expect(screen.getByText(/Untung Bersih/i)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?50\.000/)).toBeInTheDocument();

    // Pindah ke Tab Pertashop: Gross 35.000 - Biaya 5.000 = Rp30.000
    await user.click(screen.getByRole('button', { name: /^Pertashop$/i }));
    expect(screen.getByText(/Rp\s?30\.000/)).toBeInTheDocument();

    // Batalkan transaksi salah input
    await user.click(screen.getAllByRole('button', { name: /Batalkan/i })[0]);
    await user.click(screen.getByRole('button', { name: /Ya, Batalkan & Kembalikan Stok/i }));
    expect(onVoid).toHaveBeenCalledTimes(1);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/laporan/LaporanPage.test.tsx`
Expected: FAIL — `Cannot find module './LaporanPage'`

**Step 3: Write minimal implementation**

Buat `src/features/laporan/LaporanPage.tsx` menggunakan `buildFinancialSummary` dan `transactionsToCsv`:
- Pilihan rentang cepat: **Hari Ini**, **Kemarin**, **Bulan Ini**, **Pilih Tanggal**.
- **3 Tab Utama:** `Gabungan`, `Pertashop`, dan `Toko` (khusus tab `Toko` menampilkan pemisahan omzet *BBM Eceran* vs *Barang Toko*).
- Kartu angka besar dengan istilah sehari-hari: **Uang Masuk (Omzet)**, **Modal Barang**, **Pengeluaran**, **Untung Bersih**, serta rincian **Sudah Diterima Tunai/Bank** vs **Masih Kasbon**.
- Tombol **"Unduh Excel (CSV)"** dan daftar transaksi periode terpilih lengkap dengan tombol **"Batalkan"** (konfirmasi kembalikan stok).

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/laporan/LaporanPage.test.tsx`
Expected: PASS (1 test passed)

**Step 5: Commit**

```bash
git add src/features/laporan
git commit -m "feat(laporan): add 3-tab profit dashboard, transaction voiding, and excel csv download"
```

---

### Task 12: Integrasi Penuh di `App.tsx`, Konfigurasi Firebase Hosting, & Verifikasi Akhir

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Create: `firebase.json`
- Create: `.firebaserc.example`
- Create: `README.md`

**Step 1: Write the failing integration test in `src/App.test.tsx`**

Perbarui `src/App.test.tsx` untuk memverifikasi:
1. Saat belum login (`session === null`), aplikasi menampilkan halaman `LoginPage`.
2. Saat sudah login, aplikasi menampilkan `AppShell` dengan kelima modul (`Pertashop`, `Kasir Toko`, `Stok`, `Kasbon & Biaya`, `Laporan`) yang dapat berpindah dengan mulus.

**Step 2: Run test to verify it fails**

Run: `npm test -- src/App.test.tsx`
Expected: FAIL

**Step 3: Wire `App.tsx`, Firebase Hosting config (`@firebase-hosting-basics`), and `README.md`**

1. Hubungkan `AuthProvider`, `LoginPage`, `AppShell`, dan kelima halaman fitur ke `businessService` di `src/App.tsx`.
2. Buat `firebase.json` dengan rewrite SPA dan cache header optimal:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**/*.@(js|css|svg|png|webp|woff2)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      }
    ]
  }
}
```
3. Buat `.firebaserc.example` dan `README.md` berisi panduan operasional singkat:
   - Cara menjalankan `001_initial_schema_and_rls.sql`, `002_atomic_rpc_functions.sql`, dan `seed.sql` di Supabase SQL Editor.
   - Cara mematikan *Allow new users to sign up* di Supabase Auth dan mendaftarkan akun email orang tua.
   - Cara mengisi `.env` (`VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`), build (`npm run build`), dan deploy ke Firebase Hosting (`npx -y firebase-tools@latest deploy --only hosting --project <PROJECT_ID> --non-interactive`).

**Step 4: Run full verification (`@verification-before-completion`)**

Run:
```bash
npm test
npm run build
```
Expected:
- `npm test`: Seluruh test suite (`migrations`, `calculations`, `reports`, `LoginPage`, `AppShell`, `PertashopPage`, `TokoPosPage`, `StokPage`, `KasbonBiayaPage`, `LaporanPage`, `App`) **PASS (0 failures)**.
- `npm run build`: TypeScript kompilasi bersih, bundle Vite + Service Worker PWA (`dist/sw.js` & `dist/manifest.webmanifest`) berhasil dibuat tanpa error.

**Step 5: Commit**

```bash
git add .
git commit -m "feat: wire full application, add firebase hosting spa config, and complete documentation"
```
