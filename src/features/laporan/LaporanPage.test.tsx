import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LaporanPage } from './LaporanPage';
import { toLocalDateKey } from '../../domain/reports';

describe('LaporanPage', () => {
  const todayStr = toLocalDateKey(new Date().toISOString());
  const sampleTxs = [
    {
      id: 'tx-1',
      branch_id: 1 as const,
      total_revenue: 500000,
      total_profit: 35000,
      payment_method: 'SHIFT_REKAP',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: `${todayStr}T08:00:00`,
      details: [{ category: 'BBM_RESMI', product_name: 'Pertamax', quantity: 40, subtotal_revenue: 500000, subtotal_profit: 35000 }],
    },
    {
      id: 'tx-2',
      branch_id: 2 as const,
      total_revenue: 100000,
      total_profit: 20000,
      payment_method: 'TUNAI',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: `${todayStr}T09:00:00`,
      details: [{ category: 'OLI', product_name: 'Oli MPX2', quantity: 2, subtotal_revenue: 100000, subtotal_profit: 20000 }],
    },
  ];

  it('menampilkan Untung Bersih terpisah per tab Gabungan, Pertashop, dan Toko serta mendukung Batalkan Transaksi', async () => {
    const user = userEvent.setup();
    const onVoid = vi.fn().mockResolvedValue({ error: null });

    render(
      <LaporanPage
        transactions={sampleTxs}
        expenses={[
          {
            id: 'e1',
            branch_id: 1,
            expense_name: 'Listrik',
            amount: 5000,
            expense_date: todayStr,
          },
          {
            id: 'e2',
            branch_id: 2,
            expense_name: 'Plastik',
            amount: 2000,
            expense_date: todayStr,
          },
        ]}
        onVoidTransaction={onVoid}
      />,
    );

    // Default tab Gabungan: Gross 55.000 - Biaya 7.000 = Untung Bersih Rp48.000
    expect(screen.getByText(/Untung Bersih/i)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?48\.000/)).toBeInTheDocument();

    // Pindah ke Tab Pertashop: Gross 35.000 - Biaya 5.000 = Rp30.000
    await user.click(screen.getByRole('button', { name: /^Tab Pertashop$/i }));
    expect(screen.getByText(/Rp\s?30\.000/)).toBeInTheDocument();

    // Pindah ke Tab Toko: Gross 20.000 - Biaya 2.000 = Rp18.000
    await user.click(screen.getByRole('button', { name: /^Tab Toko$/i }));
    expect(screen.getByText(/Rp\s?18\.000/)).toBeInTheDocument();

    // Batalkan salah satu transaksi hari ini
    await user.click(screen.getAllByRole('button', { name: /^Batalkan$/i })[0]);
    await user.click(screen.getByRole('button', { name: /Ya, Batalkan & Kembalikan Stok/i }));
    expect(onVoid).toHaveBeenCalledTimes(1);
  });
});
