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

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO authenticated;
