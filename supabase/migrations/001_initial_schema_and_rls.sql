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

DROP POLICY IF EXISTS "family_auth_all_branches" ON branches;
DROP POLICY IF EXISTS "family_auth_all_products" ON products;
DROP POLICY IF EXISTS "family_auth_all_stock_purchases" ON stock_purchases;
DROP POLICY IF EXISTS "family_auth_all_shift_logs" ON shift_logs;
DROP POLICY IF EXISTS "family_auth_all_transactions" ON transactions;
DROP POLICY IF EXISTS "family_auth_all_transaction_details" ON transaction_details;
DROP POLICY IF EXISTS "family_auth_all_operational_expenses" ON operational_expenses;
DROP POLICY IF EXISTS "family_auth_all_stock_adjustments" ON stock_adjustments;

CREATE POLICY "family_auth_all_branches" ON branches FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_products" ON products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_stock_purchases" ON stock_purchases FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_shift_logs" ON shift_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_transactions" ON transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_transaction_details" ON transaction_details FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_operational_expenses" ON operational_expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "family_auth_all_stock_adjustments" ON stock_adjustments FOR ALL TO authenticated USING (true) WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
