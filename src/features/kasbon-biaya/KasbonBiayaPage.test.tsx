import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KasbonBiayaPage } from './KasbonBiayaPage';

describe('KasbonBiayaPage', () => {
  it('menampilkan daftar kasbon belum lunas dan memanggil onSettleKasbon saat dikonfirmasi lunas', async () => {
    const user = userEvent.setup();
    const onSettle = vi.fn().mockResolvedValue({ error: null });

    render(
      <KasbonBiayaPage
        unpaidKasbon={[
          {
            id: 'tx-k1',
            branch_id: 2,
            customer_name: 'Pak Budi',
            total_revenue: 60000,
            created_at: '2026-12-04T09:00:00Z',
            notes: 'Solar 6L',
          },
        ]}
        expenses={[]}
        onSettleKasbon={onSettle}
        onAddExpense={vi.fn()}
      />,
    );

    expect(screen.getByText('Pak Budi')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tandai Lunas Pak Budi/i }));
    await user.click(screen.getByRole('button', { name: /Ya, Sudah Dibayar/i }));

    expect(onSettle).toHaveBeenCalledWith('tx-k1');
  });

  it('mencatat pengeluaran operasional per cabang dengan tombol nama cepat', async () => {
    const user = userEvent.setup();
    const onAddExpense = vi.fn().mockResolvedValue({ error: null });

    render(
      <KasbonBiayaPage
        unpaidKasbon={[]}
        expenses={[]}
        onSettleKasbon={vi.fn()}
        onAddExpense={onAddExpense}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Pengeluaran Usaha/i }));
    await user.click(screen.getByRole('button', { name: /Listrik/i }));
    await user.type(screen.getByLabelText(/Nominal Pengeluaran/i), '150000');
    await user.click(screen.getByRole('button', { name: /Simpan Pengeluaran/i }));

    expect(onAddExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        branchId: 2,
        expenseName: 'Listrik',
        amount: 150000,
      }),
    );
  });

  it('menggunakan tanggal lokal WIB (bukan UTC kemarin) saat buka toko pagi hari sebelum jam 07:00 WIB', async () => {
    // 2026-12-05 pukul 05:30 WIB = 2026-12-04T22:30:00Z (UTC masih tanggal 4!)
    vi.setSystemTime(new Date('2026-12-05T05:30:00+07:00'));
    try {
      const user = userEvent.setup();
      render(
        <KasbonBiayaPage
          unpaidKasbon={[]}
          expenses={[]}
          onSettleKasbon={vi.fn()}
          onAddExpense={vi.fn()}
        />,
      );

      await user.click(screen.getByRole('button', { name: /Pengeluaran Usaha/i }));
      const dateInput = screen.getByLabelText(/Tanggal Pengeluaran/i) as HTMLInputElement;
      expect(dateInput.value).toBe('2026-12-05');
    } finally {
      vi.useRealTimers();
    }
  });
});
