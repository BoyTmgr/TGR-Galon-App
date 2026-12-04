# Dokumen Spesifikasi & Rencana Pembangunan Aplikasi Pencatatan Usaha (Pertashop & Toko)

**Versi Dokumen:** 1.0  
**Arsitektur:** Web App (SPA / PWA)  
**Tech Stack Utama:** HTML/JS (atau React/Vite) + Firebase Hosting + Supabase (PostgreSQL & Auth)  
**Target Biaya Infrastruktur:** Rp0 / Gratis (*Free Tier*)

---

## 1. Latar Belakang & Tujuan Sistem

### 1.1 Masalah Bisnis
Orang tua mengelola dua entitas usaha yang beroperasi secara berdampingan dengan karakteristik operasional dan keuangan yang berbeda:
1. **Pertashop (BBM Resmi Pertamina):** Menjual Pertamax dengan harga jual dan margin yang tetap/terkontrol dari Pertamina, serta pencatatan stok berbasis liter (desimal) dan pembacaan *flow meter* dispenser.
2. **Toko Umum & BBM Eceran:** Menjual Solar dan Pertalite non-resmi (harga beli dan harga jual dinamis mengikuti pasar), serta barang retail non-BBM (*sparepart* mobil, alat pertanian, oli, tabung gas LPG, dll.) dengan satuan utuh (*pieces*/tabung/botol).

### 1.2 Tujuan Aplikasi
* Memisahkan pencatatan arus kas, stok barang, dan perhitungan profit secara otomatis antara **Unit Usaha Pertashop** dan **Unit Usaha Toko**.
* Menghitung keuntungan bersih (*net margin*) secara akurat berdasarkan selisih Harga Jual dan Harga Pokok Penjualan (HPP) pada saat transaksi terjadi.
* Menyediakan antarmuka yang sederhana, cepat, dan ramah pengguna (*user-friendly*) bagi orang tua agar dapat diakses melalui HP maupun laptop tanpa instalasi rumit.

---

## 2. Arsitektur Sistem (100% Gratis)

Untuk memastikan sistem dapat diakses dari mana saja melalui tautan web dengan dukungan database relasional (SQL) tanpa biaya sewa server:

* **Frontend Hosting:** **Firebase Hosting (Spark Plan)** — Menyajikan antarmuka aplikasi web dengan SSL gratis dan dukungan *Progressive Web App* (PWA) agar bisa dipasang di layar utama HP orang tua.
* **Backend & Database:** **Supabase (Free Plan)** — Menyediakan database **PostgreSQL** berkapasitas 500 MB, REST API otomatis (`@supabase/supabase-js`), dan autentikasi pengguna.
* **Keamanan Data:** **Supabase Auth + Row Level Security (RLS)** — Membatasi akses baca/tulis database hanya untuk akun terdaftar milik keluarga.

> **Catatan Operasional Free Tier:** Proyek Supabase gratis akan masuk mode *pause* jika tidak ada aktivitas selama 7 hari berturut-turut. Karena usaha beroperasi harian, sistem akan tetap aktif secara otomatis. Jika terjadi libur panjang, database dapat diaktifkan kembali dalam 1 klik melalui dashboard Supabase.

---

## 3. Konsep Inti Logika Bisnis

### 3.1 Pemisahan Unit Usaha (*Multi-Branch / Cost Center*)
Setiap produk, stok masuk, transaksi penjualan, dan pengeluaran operasional wajib terikat pada `branch_id`:
* `branch_id = 1`: **Pertashop**
* `branch_id = 2`: **Toko**

Laporan keuangan dapat ditampilkan secara terpisah per unit usaha maupun digabungkan (*konsolidasi*) untuk melihat total performa usaha keluarga.

### 3.2 Perhitungan Profit Berbasis HPP Historis
Harga kulakan (HPP) barang seperti oli, *sparepart*, dan BBM eceran sering berubah. Oleh karena itu:
* Tabel `products` menyimpan `current_cost_price` (HPP terbaru) dan `selling_price` (harga jual saat ini).
* Saat transaksi terjadi, nilai `cost_price_at_sale` dan `selling_price_at_sale` **disalin dan dikunci** ke dalam tabel `transaction_details`.
* **Rumus Profit per Item:**
  $$\text{Profit Item} = (\text{Harga Jual Saat Transaksi} - \text{HPP Saat Transaksi}) \times \text{Kuantitas}$$

### 3.3 Manajemen Stok Multi-Satuan (*Multi-UoM*)
* **Produk Cair/BBM (`is_decimal = true`):** Menggunakan tipe data `NUMERIC(10, 2)` sehingga mendukung transaksi desimal (misal: `1.50` Liter atau input berdasarkan nominal Rupiah yang dikonversi otomatis ke liter).
* **Produk Retail/Barang (`is_decimal = false`):** Menggunakan bilangan bulat untuk satuan seperti `Pcs`, `Botol`, `Tabung`, atau `Unit`.

---

## 4. Desain Skema Database (PostgreSQL / Supabase)

### 4.1 Struktur Tabel Utama

#### 1. `branches` (Unit Usaha)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | ID Cabang (1: Pertashop, 2: Toko) |
| `name` | `VARCHAR(50) NOT NULL` | Nama unit usaha |
| `description` | `TEXT` | Keterangan tambahan |

#### 2. `products` (Master Barang & BBM)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | ID unik produk |
| `branch_id` | `INT REFERENCES branches(id)` | Pemilik produk (Pertashop / Toko) |
| `name` | `VARCHAR(100) NOT NULL` | Nama barang (misal: Pertamax, Solar Eceran, Oli MPX, Gas LPG 3kg) |
| `category` | `VARCHAR(50)` | Kategori (`BBM_RESMI`, `BBM_ECERAN`, `SPAREPART`, `OLI`, `LPG`, `ALAT_TANI`) |
| `unit` | `VARCHAR(20) NOT NULL` | Satuan (`Liter`, `Pcs`, `Botol`, `Tabung`) |
| `is_decimal` | `BOOLEAN DEFAULT FALSE` | `TRUE` untuk BBM, `FALSE` untuk barang satuan |
| `stock` | `NUMERIC(12, 2) DEFAULT 0` | Jumlah stok tersedia saat ini |
| `current_cost_price` | `NUMERIC(12, 2) NOT NULL` | Harga beli/modal (HPP) terkini |
| `selling_price` | `NUMERIC(12, 2) NOT NULL` | Harga jual terkini |
| `min_stock_alert` | `NUMERIC(10, 2) DEFAULT 5` | Batas peringatan stok menipis |
| `updated_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pembaruan terakhir |

#### 3. `stock_purchases` (Riwayat Kulakan / Stok Masuk)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | ID kulakan |
| `branch_id` | `INT REFERENCES branches(id)` | Unit usaha tujuan |
| `product_id` | `UUID REFERENCES products(id)` | Produk yang dibeli |
| `quantity` | `NUMERIC(12, 2) NOT NULL` | Jumlah stok masuk |
| `unit_cost_price` | `NUMERIC(12, 2) NOT NULL` | Harga beli per satuan saat kulakan |
| `total_cost` | `NUMERIC(14, 2) NOT NULL` | Total uang modal keluar |
| `supplier_note` | `TEXT` | Catatan (misal: DO Pertamina / Nama Sales) |
| `purchased_at` | `TIMESTAMPTZ DEFAULT NOW()` | Tanggal kulakan |

#### 4. `transactions` (Header Penjualan)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | ID transaksi |
| `branch_id` | `INT REFERENCES branches(id)` | Kamar kasir (Pertashop / Toko) |
| `total_revenue` | `NUMERIC(14, 2) NOT NULL` | Total uang masuk dari pembeli |
| `total_profit` | `NUMERIC(14, 2) NOT NULL` | Total keuntungan bersih transaksi ini |
| `payment_method` | `VARCHAR(20) DEFAULT 'TUNAI'` | Metode bayar (`TUNAI`, `QRIS`, `TRANSFER`, `KASBON`) |
| `notes` | `TEXT` | Catatan opsional (misal: nama pelanggan jika kasbon) |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu transaksi |

#### 5. `transaction_details` (Rincian Item Terjual)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | ID detail |
| `transaction_id` | `UUID REFERENCES transactions(id)` | Relasi ke header transaksi |
| `product_id` | `UUID REFERENCES products(id)` | Produk terjual |
| `quantity` | `NUMERIC(12, 2) NOT NULL` | Jumlah terjual |
| `cost_price_at_sale` | `NUMERIC(12, 2) NOT NULL` | HPP terkunci saat transaksi |
| `selling_price_at_sale`| `NUMERIC(12, 2) NOT NULL` | Harga jual terkunci saat transaksi |
| `subtotal_revenue` | `NUMERIC(14, 2) NOT NULL` | `quantity * selling_price_at_sale` |
| `subtotal_profit` | `NUMERIC(14, 2) NOT NULL` | `(selling_price - cost_price) * quantity` |

#### 6. `operational_expenses` (Pengeluaran Operasional)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | ID pengeluaran |
| `branch_id` | `INT REFERENCES branches(id)` | Beban biaya milik Pertashop atau Toko |
| `expense_name` | `VARCHAR(100) NOT NULL` | Misal: Listrik, Gaji Operator, Plastik, Uang Makan |
| `amount` | `NUMERIC(12, 2) NOT NULL` | Nominal pengeluaran |
| `expense_date` | `DATE DEFAULT CURRENT_DATE` | Tanggal pengeluaran |

### 4.2 Keamanan Database (Row Level Security)
* Semua tabel di atas wajib mengaktifkan **RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`)**.
* Kebijakan (*Policy*): Hanya pengguna dengan status `authenticated` (akun keluarga yang didaftarkan admin) yang diizinkan melakukan operasi `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.

---

## 5. Spesifikasi Fitur & Antarmuka Pengguna (UI/UX)

Karena pengguna utama adalah orang tua, desain antarmuka wajib mengutamakan **kontras tinggi, ukuran font besar, tombol jelas, dan minim langkah klik**.

### 5.1 Halaman Login
* Form sederhana berisi Email dan Password dengan opsi *"Ingat Saya"* agar orang tua tidak perlu login berulang kali di perangkat pribadi mereka.

### 5.2 Mode Pencatatan Pertashop (Kasir Khusus Pertamax)
Pertashop memiliki karakteristik khusus karena sering kali pencatatan dilakukan per shift berdasarkan angka *totalizer* (meteran dispenser) atau transaksi cepat:
* **Input Cepat Nominal / Liter:** Ketik Rp50.000 $\rightarrow$ otomatis terhitung `3.86 Liter` (berdasarkan harga Pertamax aktif).
* **Fitur Rekap Shift / Totalizer (Opsional/Sangat Disarankan):** Input *Meteran Awal* dan *Meteran Akhir* dispenser untuk mencocokkan total liter keluar vs uang fisik di laci kasir.

### 5.3 Mode Pencatatan Toko (Kasir Retail & BBM Eceran)
* **Pencarian Barang Cepat:** Ketik nama barang (misal: *"Oli"*, *"LPG"*, *"Solar"*).
* **Keranjang Belanja:** Mendukung pembelian campuran dalam 1 struk/transaksi (misal: 2 liter Pertalite eceran + 1 botol Oli + 1 busi motor).
* **Penyesuaian Harga Fleksibel:** Tombol ubah harga jual langsung di kasir jika ada pembeli eceran/grosir yang menawar harga *sparepart* atau BBM eceran.

### 5.4 Manajemen Stok & Kulakan
* Daftar seluruh barang lengkap dengan indikator warna:
  * **Hijau:** Stok aman.
  * **Kuning/Merah:** Stok menipis (di bawah `min_stock_alert`).
* Form **Tambah Stok (Kulakan)**: Saat menginput pembelian barang baru dengan harga modal yang berubah, aplikasi otomatis memperbarui `current_cost_price` menggunakan metode *Weighted Average* (rata-rata tertimbang) atau harga kulakan terbaru.

### 5.5 Dashboard Laporan & Pemisahan Profit
Menampilkan 3 tab utama yang mudah dipahami:
1. **Tab Pertashop:** Omzet kotor, Modal BBM, Biaya Operasional Pertashop, **Profit Bersih Pertashop**.
2. **Tab Toko:** Omzet kotor (rincian BBM Eceran vs Barang Toko), Modal Barang, Biaya Operasional Toko, **Profit Bersih Toko**.
3. **Tab Gabungan (Semua Usaha):** Total seluruh pemasukan dan total profit bersih keluarga hari ini, bulan ini, serta tombol **Export ke Excel/CSV**.

---

## 6. Rencana Pembangunan Bertahap (*Roadmap*)

| Fase | Fokus Pengerjaan | Rincian Tugas | Target Output |
| :--- | :--- | :--- | :--- |
| **Fase 1** | **Setup Database & Keamanan** | Membuat proyek Supabase, membuat 6 tabel SQL, memasukkan data awal (`branches` & daftar produk utama), dan mengaktifkan RLS. | Database siap pakai & aman. |
| **Fase 2** | **Inisialisasi Frontend & Auth** | Setup proyek web (HTML/JS + Tailwind CSS atau React), menghubungkan `@supabase/supabase-js`, dan membuat halaman Login. | Aplikasi bisa diakses & login berfungsi. |
| **Fase 3** | **Modul Master Produk & Stok** | Membuat halaman daftar barang, filter per cabang (Pertashop vs Toko), dan form input kulakan (stok masuk + update HPP). | Data barang & stok awal terinput lengkap. |
| **Fase 4** | **Modul Kasir (Pertashop & Toko)** | Membangun halaman pencatatan penjualan dengan pemisahan cabang, pengurangan stok otomatis, dan penguncian HPP transaksi. | Transaksi harian sudah bisa dicatat. |
| **Fase 5** | **Laporan Profit & Export Excel** | Membuat halaman ringkasan keuangan terpisah & gabungan, pencatatan pengeluaran operasional, serta fitur unduh laporan Excel. | Orang tua bisa memantau profit bersih. |
| **Fase 6** | **Deploy & Uji Coba Lapangan** | Deploy aplikasi ke **Firebase Hosting**, pasang ikon PWA di HP orang tua, dan uji coba pencatatan paralel selama 1 minggu. | Aplikasi resmi digunakan operasional. |

---

## 7. Tips Implementasi agar Sukses Dipakai Orang Tua

1. **Mulai dari Data Barang Terlaris:** Jangan langsung memasukkan ribuan jenis baut/sparepart di hari pertama. Masukkan terlebih dahulu Pertamax, Pertalite, Solar, Gas LPG, Oli, dan 20–30 sparepart yang paling sering laku. Barang lain bisa diinput sambil jalan saat ada pembeli atau saat kulakan.
2. **Sediakan Fitur *Stock Opname* (Penyesuaian Stok):** Pada tangki BBM (Pertashop maupun jerigen eceran), selalu ada potensi penyusutan/penguapan alami sekitar 0,1%–0,5%. Sediakan menu *"Koreksi Stok Fisik"* agar stok di aplikasi selalu sinkron dengan kondisi tangki sebenarnya.
3. **Gunakan Bahasa Sehari-hari di Aplikasi:** Hindari istilah teknis akuntansi yang membingungkan di antarmuka pengguna. Gunakan istilah yang akrab seperti **"Uang Masuk"**, **"Modal Barang"**, **"Pengeluaran"**, dan **"Untung Bersih"**.