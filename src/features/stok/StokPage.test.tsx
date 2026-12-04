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
  {
    id: 'p2',
    branch_id: 1 as const,
    name: 'Pertamax',
    category: 'BBM_RESMI',
    unit: 'Liter',
    is_decimal: true,
    stock: 1200,
    current_cost_price: 11800,
    selling_price: 12500,
    min_stock_alert: 300,
    is_active: true,
  },
];

describe('StokPage', () => {
  it('menampilkan indikator Stok Menipis / Stok Aman dan menghitung preview HPP rata-rata saat kulakan', async () => {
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
    expect(screen.getByText(/Stok Aman/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kulakan Masuk Gas LPG 3kg/i }));
    await user.type(screen.getByLabelText(/Jumlah Masuk/i), '7');
    await user.type(screen.getByLabelText(/Harga Beli Satuan Baru/i), '19000');

    // (3 * 18000 + 7 * 19000) / 10 = 18700
    expect(screen.getByText(/Rp\s?18\.700/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan Kulakan/i }));
    expect(onPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'p1',
        quantity: 7,
        unitCostPrice: 19000,
      }),
    );
  });

  it('mendukung fitur Koreksi Stok Fisik (Stock Opname) dengan alasan wajib', async () => {
    const user = userEvent.setup();
    const onAdjust = vi.fn().mockResolvedValue({ error: null });

    render(
      <StokPage
        products={sampleProducts}
        onPurchaseStock={vi.fn()}
        onSaveProduct={vi.fn()}
        onAdjustStock={onAdjust}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Koreksi Stok Pertamax/i }));
    const newStockInput = screen.getByLabelText(/Stok Fisik Sebenarnya/i);
    await user.clear(newStockInput);
    await user.type(newStockInput, '1195.5');
    await user.type(screen.getByLabelText(/Alasan Koreksi/i), 'Penyusutan penguapan tangki');

    await user.click(screen.getByRole('button', { name: /Simpan Koreksi Stok/i }));
    expect(onAdjust).toHaveBeenCalledWith({
      productId: 'p2',
      newStock: 1195.5,
      reason: 'Penyusutan penguapan tangki',
    });
  });

  it('menggulir layar ke atas otomatis saat tombol aksi produk diklik agar form langsung terlihat di HP', async () => {
    const user = userEvent.setup();
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <StokPage
        products={sampleProducts}
        onPurchaseStock={vi.fn()}
        onSaveProduct={vi.fn()}
        onAdjustStock={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Kulakan Masuk Gas LPG 3kg/i }));
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollSpy.mockRestore();
  });
});
