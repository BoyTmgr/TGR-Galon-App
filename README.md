# Aplikasi Pencatatan Usaha Keluarga (Pertashop & Toko)

Aplikasi web **Mobile-First PWA** gratis (**Rp0 / Free Tier**) untuk memisahkan pencatatan arus kas, stok (liter desimal & satuan utuh), piutang kasbon, pengeluaran operasional, dan perhitungan **Untung Bersih** berbasis HPP historis antara **Pertashop (`branch_id = 1`)** dan **Toko Umum / BBM Eceran (`branch_id = 2`)**.

---

## Fitur Utama

1. **Pertashop (Rekap Shift Totalizer Utama):**
   - *Meteran Awal* terisi otomatis dari shift terakhir, ketik *Meteran Akhir* untuk menghitung otomatis total liter keluar, total penjualan, dan **Uang Tunai Wajib Ada di Laci** setelah dikurangi QRIS/Transfer/Kasbon shift.
   - Stok tangki Pertamax terpotong tepat satu kali secara atomik.
   - Mode sekunder *Input Eceran Cepat* (nominal instan Rp15.000–Rp100.000).
2. **Kasir Toko & BBM Eceran:**
   - Kalkulator dua arah **Nominal Rupiah ⇄ Liter** untuk Solar/Pertalite eceran.
   - Belanja campuran satu keranjang (BBM eceran + LPG/Galon + Oli + Sparepart), fitur **Ubah Harga** saat tawar-menawar, dan validasi nama pelanggan wajib untuk **KASBON**.
3. **Stok, Kulakan (*Weighted Average*), & Koreksi Stok Fisik:**
   - Lencana warna **Stok Aman (Hijau)** vs **Stok Menipis (Merah)**.
   - Kulakan otomatis memperbarui HPP menggunakan metode rata-rata tertimbang (*Weighted Average*).
   - Menu **Koreksi Stok Fisik (Opname)** untuk mencatat penyusutan/penguapan alami BBM.
4. **Kasbon & Biaya Operasional:**
   - Daftar nota kasbon belum dibayar lengkap dengan tombol konfirmasi **Tandai Lunas** 1-klik.
   - Pencatatan biaya listrik, gaji operator, uang makan, plastik, dll. per unit usaha.
5. **Laporan 3 Tab & Ekspor Excel (CSV):**
   - Ringkasan terpisah **Pertashop**, **Toko** (dirinci *BBM Eceran* vs *Barang Toko*), dan **Gabungan Keluarga**.
   - Tombol **Batalkan Transaksi** (otomatis mengembalikan stok jika salah ketik) serta unduh file `.csv` siap buka di Microsoft Excel.

---

## Cara Setup & Menjalankan

### 1. Setup Database Supabase (Gratis)
1. Buat proyek baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka menu **SQL Editor**, lalu jalankan secara berurutan isi file berikut:
   - `supabase/migrations/001_initial_schema_and_rls.sql`
   - `supabase/migrations/002_atomic_rpc_functions.sql`
   - `supabase/migrations/003_grant_authenticated_permissions.sql`
   - `supabase/seed.sql` *(opsional untuk data awal cabang & produk)*
3. Buka **Authentication → Providers → Email**, matikan opsi **Allow new users to sign up** (agar publik tidak bisa mendaftar), lalu tambahkan akun email & kata sandi orang tua melalui **Authentication → Users → Add user**.
4. Salin **Project URL** dan **anon public key** dari **Project Settings → API**.

### 2. Konfigurasi Lokal
Salin `.env.example` menjadi `.env` lalu isi kredensial Supabase Anda:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Jalankan di komputer lokal:

```bash
npm install
npm run dev
```

Jalankan seluruh pengujian otomatis:

```bash
npm test
```

### 3. Deploy Gratis ke Firebase Hosting & Pasang PWA di HP Orang Tua
1. Salin `.firebaserc.example` menjadi `.firebaserc` dan isi Project ID Firebase Anda.
2. Build & deploy:
   ```bash
   npm run build
   npx -y firebase-tools@latest deploy --only hosting --project <FIREBASE_PROJECT_ID> --non-interactive
   ```
3. Buka URL Firebase Hosting di Chrome (Android) atau Safari (iPhone) pada HP orang tua, login satu kali, lalu pilih menu **"Tambahkan ke Layar Utama" (*Add to Home Screen*)** agar muncul seperti aplikasi penuh.
