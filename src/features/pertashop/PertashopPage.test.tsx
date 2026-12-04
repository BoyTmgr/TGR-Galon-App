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
  it('mengisi Meteran Awal otomatis, menghitung tunai laci setelah potong QRIS & Kasbon, dan menyimpan shift', async () => {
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
    await user.type(screen.getByLabelText(/Uang Masuk QRIS/i), '200000');

    // Tambah 1 peminjam kasbon Rp50.000
    await user.click(screen.getByRole('button', { name: /Tambah Peminjam Kasbon/i }));
    await user.type(screen.getByPlaceholderText(/Nama peminjam/i), 'Pak Hasan');
    await user.type(screen.getByPlaceholderText(/Nominal Rp/i), '50000');

    // 100 Liter * Rp12.500 = Rp1.250.000; dikurangi QRIS 200rb + Kasbon 50rb = Tunai Laci Rp1.000.000
    expect(screen.getByText(/100 Liter/i)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?1\.000\.000/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan Rekap Shift/i }));
    expect(onSubmitShift).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'prod-pertamax',
        meterStart: 1200,
        meterEnd: 1300,
        qrisAmount: 200000,
        kasbonItems: [{ customer_name: 'Pak Hasan', amount: 50000 }],
      }),
    );
  });

  it('menolak simpan jika Meteran Akhir <= Meteran Awal dan mempertahankan angka jika koneksi gagal', async () => {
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

  it('mendukung mode opsional Input Eceran Cepat dengan tombol nominal instan', async () => {
    const user = userEvent.setup();
    const onSubmitQuickSale = vi.fn().mockResolvedValue({ error: null });

    render(
      <PertashopPage
        product={pertamaxProduct}
        lastMeterEnd={1200}
        onSubmitShift={vi.fn()}
        onSubmitQuickSale={onSubmitQuickSale}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Input Eceran Cepat/i }));
    await user.click(screen.getByRole('button', { name: /Rp\s?50\.000/i }));
    expect(screen.getByText(/4 Liter/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan Penjualan Eceran/i }));
    expect(onSubmitQuickSale).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: 4,
        paymentMethod: 'TUNAI',
      }),
    );
  });
});
