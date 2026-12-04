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
