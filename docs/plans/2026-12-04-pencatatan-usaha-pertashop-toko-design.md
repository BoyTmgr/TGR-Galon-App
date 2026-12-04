# Desain Sistem Aplikasi Pencatatan Usaha (Pertashop & Toko)

**Tanggal:** 2026-12-04  
**Status:** Tervalidasi  
**Target Infrastruktur:** Rp0 / 100% Free Tier (Firebase Hosting Spark + Supabase Free Plan)

---

## 1. Tujuan & Konteks Operasional

Orang tua mengelola dua unit usaha berdampingan dengan karakter operasional berbeda:
1. **Pertashop (`branch_id = 1`):** Menjual BBM resmi (Pertamax) berbasis liter desimal dan angka *totalizer* dispenser per shift.
2. **Toko Umum & BBM Eceran (`branch_id = 2`):** Menjual Pertalite/Solar eceran (liter desimal, harga dinamis) serta barang retail satuan utuh (Gas LPG 3kg, Galon isi ulang, Oli, Sparepart, Alat Pertanian).

Sistem memisahkan arus kas, stok, biaya operasional, dan untung bersih kedua unit usaha secara otomatis sekaligus menyediakan pandangan gabungan usaha keluarga dengan antarmuka **Mobile-First** yang besar, kontras tinggi, dan ramah orang tua.

---

## 2. Keputusan Desain Kunci (Hasil Brainstorming)

1. **Alur Harian Pertashop:** Mengutamakan **Rekap Shift Totalizer** (*Meteran Awal* & *Meteran Akhir* otomatis menghitung liter keluar, potong stok tangki satu kali, omzet, profit, serta pemisahan uang tunai laci vs QRIS/Transfer/Kasbon). Mode *Input Eceran Cepat* tetap disediakan opsional.
2. **Pengguna & Hak Akses:** Hanya dipakai oleh **akun keluarga/orang tua** (`authenticated` di Supabase Auth; pendaftaran publik ditutup). Semua akun keluarga dapat melihat modal HPP dan untung bersih tanpa kerumitan *role-based access* berlapis.
3. **Pelacakan Kasbon Sederhana:** Transaksi `KASBON` mewajibkan nama pelanggan (`customer_name`), berstatus awal `BELUM_LUNAS`, tampil di menu **Daftar Kasbon**, dan dilunasi lewat 1 tombol **"Tandai Lunas"** (`settle_kasbon`) tanpa menggandakan omzet/profit penjualan.
4. **Produk Tukar Wadah (LPG / Galon):** Hanya melacak **stok isi siap jual** (prinsip YAGNI). Penjualan tabung/galon perdana dicatat sebagai item produk terpisah.
5. **Pembaruan HPP Kulakan:** Menggunakan metode **Weighted Average (Rata-rata Tertimbang)** otomatis saat stok masuk jika `stok_lama > 0`, dan langsung menggunakan harga beli terbaru jika `stok_lama <= 0`.
6. **Perangkat & Koneksi:** PWA **Mobile-First** untuk layar HP dengan koneksi internet normal (tanpa antrean *offline sync* yang rumit, namun form aman tidak hilang saat sinyal kedip).

---

## 3. Arsitektur & Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons.
- **PWA:** `vite-plugin-pwa` agar aplikasi dapat dipasang sebagai ikon layar utama HP orang tua.
- **Hosting:** Firebase Hosting (Spark Plan, SSL otomatis).
- **Backend & Database:** Supabase (PostgreSQL 15+, Supabase Auth dengan `persistSession: true`, dan Row Level Security).
- **Integritas Transaksi:** Fungsi RPC PostgreSQL (PL/pgSQL) untuk semua mutasi stok dan uang agar 100% atomik.
- **Export Laporan:** Pembuatan file `.csv` / Excel kompatibel langsung di sisi klien (tanpa biaya server tambahan).
- **Testing:** Vitest + React Testing Library (pendekatan TDD).

---

## 4. Skema Database PostgreSQL (8 Tabel)

Seluruh tabel wajib mengaktifkan `ROW LEVEL SECURITY` dengan kebijakan akses penuh khusus peran `authenticated`.

### 4.1 `branches`
- `id SERIAL PRIMARY KEY` (`1`: Pertashop, `2`: Toko)
- `name VARCHAR(50) NOT NULL`
- `description TEXT`

### 4.2 `products`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `name VARCHAR(100) NOT NULL`
- `category VARCHAR(50) NOT NULL` (`BBM_RESMI`, `BBM_ECERAN`, `LPG_GALON`, `OLI`, `SPAREPART`, `ALAT_TANI`, `LAINNYA`)
- `unit VARCHAR(20) NOT NULL` (`Liter`, `Tabung`, `Galon`, `Botol`, `Pcs`)
- `is_decimal BOOLEAN NOT NULL DEFAULT FALSE`
- `stock NUMERIC(12,2) NOT NULL DEFAULT 0`
- `current_cost_price NUMERIC(12,2) NOT NULL`
- `selling_price NUMERIC(12,2) NOT NULL`
- `min_stock_alert NUMERIC(10,2) NOT NULL DEFAULT 5`
- `is_active BOOLEAN NOT NULL DEFAULT TRUE`
- `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.3 `stock_purchases`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `product_id UUID NOT NULL REFERENCES products(id)`
- `quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0)`
- `unit_cost_price NUMERIC(12,2) NOT NULL CHECK (unit_cost_price >= 0)`
- `total_cost NUMERIC(14,2) NOT NULL`
- `previous_stock NUMERIC(12,2) NOT NULL`
- `new_weighted_cost NUMERIC(12,2) NOT NULL`
- `supplier_note TEXT`
- `purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.4 `shift_logs` (Khusus Rekap Totalizer Pertashop)
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `product_id UUID NOT NULL REFERENCES products(id)`
- `meter_start NUMERIC(12,2) NOT NULL`
- `meter_end NUMERIC(12,2) NOT NULL CHECK (meter_end > meter_start)`
- `total_liters NUMERIC(12,2) NOT NULL`
- `unit_cost_at_shift NUMERIC(12,2) NOT NULL`
- `selling_price_at_shift NUMERIC(12,2) NOT NULL`
- `total_revenue NUMERIC(14,2) NOT NULL`
- `total_profit NUMERIC(14,2) NOT NULL`
- `cash_amount NUMERIC(14,2) NOT NULL DEFAULT 0`
- `qris_amount NUMERIC(14,2) NOT NULL DEFAULT 0`
- `transfer_amount NUMERIC(14,2) NOT NULL DEFAULT 0`
- `kasbon_amount NUMERIC(14,2) NOT NULL DEFAULT 0`
- `physical_cash_counted NUMERIC(14,2)`
- `notes TEXT`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.5 `transactions`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `shift_log_id UUID REFERENCES shift_logs(id)`
- `total_revenue NUMERIC(14,2) NOT NULL`
- `total_profit NUMERIC(14,2) NOT NULL`
- `payment_method VARCHAR(20) NOT NULL DEFAULT 'TUNAI'` (`TUNAI`, `QRIS`, `TRANSFER`, `KASBON`, `SHIFT_REKAP`)
- `payment_status VARCHAR(20) NOT NULL DEFAULT 'LUNAS'` (`LUNAS`, `BELUM_LUNAS`, `BATAL`)
- `customer_name VARCHAR(100)`
- `paid_at TIMESTAMPTZ`
- `notes TEXT`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.6 `transaction_details`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE`
- `product_id UUID NOT NULL REFERENCES products(id)`
- `quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0)`
- `cost_price_at_sale NUMERIC(12,2) NOT NULL`
- `selling_price_at_sale NUMERIC(12,2) NOT NULL`
- `subtotal_revenue NUMERIC(14,2) NOT NULL`
- `subtotal_profit NUMERIC(14,2) NOT NULL`

### 4.7 `operational_expenses`
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `expense_name VARCHAR(100) NOT NULL`
- `amount NUMERIC(12,2) NOT NULL CHECK (amount > 0)`
- `notes TEXT`
- `expense_date DATE NOT NULL DEFAULT CURRENT_DATE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.8 `stock_adjustments` (Koreksi Stok Fisik / Penyusutan BBM)
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `branch_id INT NOT NULL REFERENCES branches(id)`
- `product_id UUID NOT NULL REFERENCES products(id)`
- `old_stock NUMERIC(12,2) NOT NULL`
- `new_stock NUMERIC(12,2) NOT NULL`
- `difference NUMERIC(12,2) NOT NULL`
- `reason TEXT NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

---

## 5. Fungsi RPC Atomik (PostgreSQL)

1. **`record_sale(...)`:** Mengunci baris produk (`FOR UPDATE`), mengunci `cost_price_at_sale`, mendukung harga jual kustom (tawar), memotong stok, dan memberi status `BELUM_LUNAS` otomatis jika `payment_method = 'KASBON'`.
2. **`record_pertashop_shift(...)`:** Menghitung `total_liters = meter_end - meter_start`, memotong stok Pertamax tepat satu kali, menyimpan `shift_logs`, membuat transaksi kasbon terpisah (`BELUM_LUNAS`) untuk setiap peminjam di shift tersebut, dan mencatat sisa penjualan lunas dalam satu transaksi rekap shift.
3. **`record_stock_purchase(...)`:** Menghitung HPP *Weighted Average* (`stok_lama > 0` menggunakan rata-rata tertimbang; `stok_lama <= 0` menggunakan harga kulakan terbaru), menambah stok, opsional memperbarui harga jual, dan menyimpan `stock_purchases`.
4. **`settle_kasbon(p_transaction_id)`:** Mengubah `payment_status` dari `BELUM_LUNAS` menjadi `LUNAS` serta mengisi `paid_at = NOW()` tanpa menggandakan omzet maupun profit.
5. **`adjust_stock(...)`:** Menyamakan `products.stock` dengan hasil ukur fisik tangki/rak dan mencatat selisihnya di `stock_adjustments`.
6. **`void_transaction(p_transaction_id)`:** Membatalkan transaksi salah ketik (`payment_status = 'BATAL'`) dan mengembalikan stok barang secara atomik.

---

## 6. Tata Letak UI/UX Mobile-First

- **Tipografi & Kontras:** Font dasar `16px–18px`, tinggi tombol minimal `48px–56px`, tema warna **Biru** (Pertashop) vs **Hijau** (Toko), istilah ramah orang tua (*Uang Masuk, Modal Barang, Pengeluaran, Kasbon Belum Lunas, Untung Bersih*).
- **5 Menu Navigasi Bawah:**
  1. **Pertashop:** Form utama Rekap Shift Totalizer (*Meteran Awal* otomatis dari shift terakhir) + tab sekunder Input Eceran Cepat.
  2. **Kasir Toko:** Pencarian cepat, filter kategori, konversi dua arah Rupiah ⇄ Liter untuk BBM Eceran, ubah harga jual fleksibel, dan keranjang campuran.
  3. **Stok:** Indikator warna stok aman/menipis, form Kulakan Masuk, Tambah/Edit Barang, dan Koreksi Stok Fisik.
  4. **Kasbon & Biaya:** Daftar Kasbon `BELUM_LUNAS` (tombol 1-klik *"Tandai Lunas"*) dan pencatatan Pengeluaran Operasional per cabang.
  5. **Laporan:** Filter tanggal (*Hari Ini, Kemarin, Bulan Ini, Kustom*), 3 Tab (*Pertashop, Toko, Gabungan*), rincian Kas Masuk vs Masih Kasbon, riwayat transaksi hari ini (+ tombol *Batalkan*), dan tombol **Unduh CSV/Excel**.

---

## 7. Pengaman Error & Strategi Pengujian

- **Pengaman Lapangan:** Kunci tombol simpan saat *loading* (anti-dobel), validasi `meter_end > meter_start`, peringatan lonjakan liter tidak wajar, peringatan kuning stok habis tanpa memblokir antrean pembeli, form tidak ter-reset saat sinyal kedip, dan sesi login awet.
- **Strategi TDD (Vitest & Testing Library):**
  - *Unit Test:* Kalkulator Liter ⇄ Rupiah, perhitungan profit HPP terkunci, rumus *Weighted Average* (stok positif, nol, negatif), rekonsiliasi shift totalizer, agregasi laporan 3 tab, dan generator CSV.
  - *Component Test:* Keranjang Kasir Toko, validasi form Shift Pertashop, pelunasan Kasbon, dan *guard* anti-klik ganda.
