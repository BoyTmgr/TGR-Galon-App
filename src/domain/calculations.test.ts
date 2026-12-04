import {
  rupiahToLiters,
  litersToRupiah,
  calculateItemProfit,
  calculateWeightedAverageCost,
  calculatePertashopShiftPreview,
  formatRupiah,
  formatQty,
} from './calculations';

describe('Domain Calculations', () => {
  it('mengonversi nominal Rupiah ke Liter 2 desimal secara akurat', () => {
    expect(rupiahToLiters(50000, 12950)).toBe(3.86);
    expect(rupiahToLiters(25000, 12500)).toBe(2);
    expect(rupiahToLiters(10000, 0)).toBe(0);
  });

  it('mengonversi Liter ke nominal Rupiah bulat', () => {
    expect(litersToRupiah(1.5, 12000)).toBe(18000);
    expect(litersToRupiah(0, 12000)).toBe(0);
  });

  it('menghitung profit item dari selisih harga jual dan HPP terkunci', () => {
    expect(calculateItemProfit(12000, 10000, 2.5)).toBe(5000);
  });

  it('menghitung HPP Weighted Average saat stok lama positif maupun <= 0', () => {
    expect(calculateWeightedAverageCost(10, 40000, 10, 44000)).toBe(42000);
    expect(calculateWeightedAverageCost(0, 40000, 10, 45000)).toBe(45000);
    expect(calculateWeightedAverageCost(-2, 40000, 10, 45000)).toBe(45000);
  });

  it('menghitung preview shift totalizer Pertashop termasuk sisa uang tunai laci', () => {
    const preview = calculatePertashopShiftPreview({
      meterStart: 1000,
      meterEnd: 1100,
      sellingPrice: 12500,
      costPrice: 11800,
      qrisAmount: 150000,
      transferAmount: 100000,
      kasbonTotal: 50000,
    });

    expect(preview.isValid).toBe(true);
    expect(preview.totalLiters).toBe(100);
    expect(preview.totalRevenue).toBe(1250000);
    expect(preview.totalProfit).toBe(70000);
    expect(preview.expectedCash).toBe(950000);
    expect(preview.isUnusualSpike).toBe(false);
  });

  it('menolak meter_end <= meter_start dan menandai lonjakan liter tidak wajar (> 2000 Liter)', () => {
    const invalid = calculatePertashopShiftPreview({
      meterStart: 1200,
      meterEnd: 1190,
      sellingPrice: 12500,
      costPrice: 11800,
      qrisAmount: 0,
      transferAmount: 0,
      kasbonTotal: 0,
    });
    expect(invalid.isValid).toBe(false);

    const spike = calculatePertashopShiftPreview({
      meterStart: 100,
      meterEnd: 5100,
      sellingPrice: 12500,
      costPrice: 11800,
      qrisAmount: 0,
      transferAmount: 0,
      kasbonTotal: 0,
    });
    expect(spike.isUnusualSpike).toBe(true);
  });

  it('memformat mata uang Rupiah dan kuantitas desimal vs satuan utuh', () => {
    expect(formatRupiah(1250000)).toMatch(/Rp\s?1\.250\.000/);
    expect(formatQty(3.86, true, 'Liter')).toBe('3,86 Liter');
    expect(formatQty(5, false, 'Tabung')).toBe('5 Tabung');
  });
});
