INSERT INTO branches (id, name, description) VALUES
  (1, 'Pertashop', 'Unit BBM Resmi Pertamina (Pertamax)'),
  (2, 'Toko', 'Toko Umum, LPG/Galon, Oli, Sparepart & BBM Eceran')
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('branches', 'id'), COALESCE((SELECT MAX(id) FROM branches), 1));

INSERT INTO products (branch_id, name, category, unit, is_decimal, stock, current_cost_price, selling_price, min_stock_alert)
SELECT v.branch_id, v.name, v.category, v.unit, v.is_decimal, v.stock, v.current_cost_price, v.selling_price, v.min_stock_alert
FROM (
  VALUES
    (1, 'Pertamax', 'BBM_RESMI', 'Liter', true, 1500.00, 11800.00, 12500.00, 300.00),
    (2, 'Pertalite Eceran', 'BBM_ECERAN', 'Liter', true, 100.00, 10000.00, 12000.00, 20.00),
    (2, 'Solar Eceran', 'BBM_ECERAN', 'Liter', true, 150.00, 7200.00, 9000.00, 30.00),
    (2, 'Gas LPG 3kg (Isi)', 'LPG_GALON', 'Tabung', false, 25.00, 18000.00, 22000.00, 5.00),
    (2, 'Air Galon Isi Ulang', 'LPG_GALON', 'Galon', false, 20.00, 4000.00, 6000.00, 5.00),
    (2, 'Oli MPX2 0.8L', 'OLI', 'Botol', false, 12.00, 42000.00, 52000.00, 3.00)
) AS v(branch_id, name, category, unit, is_decimal, stock, current_cost_price, selling_price, min_stock_alert)
WHERE NOT EXISTS (
  SELECT 1 FROM products p WHERE p.branch_id = v.branch_id AND p.name = v.name
);
