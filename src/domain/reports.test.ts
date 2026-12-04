import { buildFinancialSummary, transactionsToCsv, filterByDateRange } from './reports';

describe('Financial Summary & CSV Export', () => {
  const sampleTransactions = [
    {
      id: 't1',
      branch_id: 1 as const,
      total_revenue: 1250000,
      total_profit: 70000,
      payment_method: 'SHIFT_REKAP',
      payment_status: 'LUNAS' as const,
      customer_name: null,
      created_at: '2026-12-04T10:00:00.000Z',
      details: [{ category: 'BBM_RESMI', product_name: 'Pertamax', quantity: 100, subtotal_revenue: 1250000, subtotal_profit: 70000 }],
    },
    {
      id: 't2',
      branch_id: 2 as const,
      total_revenue: 74000,
      total_profit: 14000,
      payment_method: 'KASBON',
      payment_status: 'BELUM_LUNAS' as const,
      customer_name: 'Pak Budi',
      created_at: '2026-12-04T11:00:00.000Z',
      details: [
        { category: 'BBM_ECERAN', product_name: 'Pertalite Eceran', quantity: 2, subtotal_revenue: 24000, subtotal_profit: 4000 },
        { category: 'OLI', product_name: 'Oli MPX2', quantity: 1, subtotal_revenue: 50000, subtotal_profit: 10000 },
      ],
    },
    {
      id: 't3-void',
      branch_id: 2 as const,
      total_revenue: 999000,
      total_profit: 99000,
      payment_method: 'TUNAI',
      payment_status: 'BATAL' as const,
      customer_name: null,
      created_at: '2026-12-04T12:00:00.000Z',
      details: [],
    },
  ];

  const sampleExpenses = [
    { id: 'e1', branch_id: 1 as const, expense_name: 'Listrik Pertashop', amount: 20000, expense_date: '2026-12-04' },
    { id: 'e2', branch_id: 2 as const, expense_name: 'Plastik Toko', amount: 4000, expense_date: '2026-12-04' },
  ];

  it('memisahkan omzet, HPP, biaya operasional, untung bersih, dan kasbon secara tepat per tab', () => {
    const summary = buildFinancialSummary(sampleTransactions, sampleExpenses);

    expect(summary.pertashop.revenue).toBe(1250000);
    expect(summary.pertashop.cogs).toBe(1180000);
    expect(summary.pertashop.expenses).toBe(20000);
    expect(summary.pertashop.netProfit).toBe(50000);

    expect(summary.toko.revenue).toBe(74000);
    expect(summary.toko.bbmEceranRevenue).toBe(24000);
    expect(summary.toko.retailGoodsRevenue).toBe(50000);
    expect(summary.toko.unpaidKasbon).toBe(74000);
    expect(summary.toko.netProfit).toBe(10000);

    expect(summary.combined.revenue).toBe(1324000);
    expect(summary.combined.netProfit).toBe(60000);
    expect(summary.combined.cashReceived).toBe(1250000);
    expect(summary.combined.unpaidKasbon).toBe(74000);
  });

  it('memfilter transaksi & pengeluaran berdasarkan rentang tanggal YYYY-MM-DD', () => {
    const filtered = filterByDateRange(
      sampleTransactions,
      sampleExpenses,
      '2026-12-04',
      '2026-12-04',
    );
    expect(filtered.transactions).toHaveLength(3);
    expect(filtered.expenses).toHaveLength(2);

    const emptyFiltered = filterByDateRange(
      sampleTransactions,
      sampleExpenses,
      '2026-12-01',
      '2026-12-03',
    );
    expect(emptyFiltered.transactions).toHaveLength(0);
    expect(emptyFiltered.expenses).toHaveLength(0);
  });

  it('menghasilkan string CSV ber-BOM UTF-8 siap buka di Microsoft Excel tanpa transaksi BATAL', () => {
    const csv = transactionsToCsv(sampleTransactions);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Pak Budi');
    expect(csv).toContain('Pertashop');
    expect(csv).not.toContain('999000');
  });
});
