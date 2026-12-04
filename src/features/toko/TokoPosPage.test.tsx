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
  it('mendukung belanja campuran BBM desimal (via nominal Rupiah) + barang satuan, ubah harga tawar, peringatan stok 0 tanpa blokir, dan validasi kasbon', async () => {
    const user = userEvent.setup();
    const onCheckout = vi.fn().mockResolvedValue({ error: null });

    render(<TokoPosPage products={storeProducts} onCheckout={onCheckout} />);

    // 1. Pilih Solar Eceran Rp25.000 -> 2.5 Liter
    await user.click(screen.getByRole('button', { name: /Pilih Solar Eceran/i }));
    await user.type(screen.getByLabelText(/Masukkan Nominal Rupiah/i), '25000');
    await user.click(screen.getByRole('button', { name: /Masukkan Keranjang/i }));

    // 2. Tambah Oli MPX2 (stok 0 -> peringatan kuning muncul tapi tidak memblokir)
    await user.click(screen.getByRole('button', { name: /Tambah Oli MPX2/i }));
    expect(screen.getByText(/Stok tercatat habis/i)).toBeInTheDocument();

    // 3. Tawar harga Oli MPX2 dari 52000 jadi 50000
    await user.click(screen.getByRole('button', { name: /Ubah Harga Oli MPX2/i }));
    const customPriceInput = screen.getByLabelText(/Harga Jual Oli MPX2/i);
    await user.clear(customPriceInput);
    await user.type(customPriceInput, '50000');

    // Total belanja: Rp25.000 + Rp50.000 = Rp75.000
    expect(screen.getByText(/Rp\s?75\.000/)).toBeInTheDocument();

    // 4. Pilih metode KASBON -> tombol Simpan terkunci sebelum nama diisi
    await user.click(screen.getByRole('button', { name: /^KASBON$/i }));
    expect(screen.getByRole('button', { name: /Simpan Transaksi/i })).toBeDisabled();

    await user.type(screen.getByLabelText(/Nama Pelanggan Kasbon/i), 'Pak RT');
    await user.click(screen.getByRole('button', { name: /Simpan Transaksi/i }));

    expect(onCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'KASBON',
        customerName: 'Pak RT',
        items: [
          { product_id: 'p-solar', quantity: 2.5, selling_price: 10000 },
          { product_id: 'p-oli', quantity: 1, selling_price: 50000 },
        ],
      }),
    );
  });
});
