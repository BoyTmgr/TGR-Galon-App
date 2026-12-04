export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function rupiahToLiters(amountRp: number, pricePerLiter: number): number {
  if (pricePerLiter <= 0 || amountRp <= 0) return 0;
  return round2(amountRp / pricePerLiter);
}

export function litersToRupiah(liters: number, pricePerLiter: number): number {
  if (liters <= 0 || pricePerLiter <= 0) return 0;
  return Math.round(liters * pricePerLiter);
}

export function calculateItemProfit(
  sellingPrice: number,
  costPrice: number,
  quantity: number,
): number {
  return round2((sellingPrice - costPrice) * quantity);
}

export function calculateWeightedAverageCost(
  oldStock: number,
  oldCost: number,
  addedQty: number,
  newUnitCost: number,
): number {
  if (addedQty <= 0) return round2(oldCost);
  if (oldStock <= 0) return round2(newUnitCost);
  return round2((oldStock * oldCost + addedQty * newUnitCost) / (oldStock + addedQty));
}

export interface ShiftPreviewInput {
  meterStart: number;
  meterEnd: number;
  sellingPrice: number;
  costPrice: number;
  qrisAmount: number;
  transferAmount: number;
  kasbonTotal: number;
}

export function calculatePertashopShiftPreview(input: ShiftPreviewInput) {
  const totalLiters = round2(input.meterEnd - input.meterStart);
  if (totalLiters <= 0) {
    return {
      isValid: false,
      error: 'Meteran Akhir harus lebih besar dari Meteran Awal.',
      totalLiters: 0,
      totalRevenue: 0,
      totalProfit: 0,
      expectedCash: 0,
      isUnusualSpike: false,
    };
  }

  const totalRevenue = Math.round(totalLiters * input.sellingPrice);
  const totalProfit = round2(totalLiters * (input.sellingPrice - input.costPrice));
  const nonCash = input.qrisAmount + input.transferAmount + input.kasbonTotal;
  const expectedCash = totalRevenue - nonCash;

  if (expectedCash < 0) {
    return {
      isValid: false,
      error: 'Total QRIS + Transfer + Kasbon melebihi total penjualan shift.',
      totalLiters,
      totalRevenue,
      totalProfit,
      expectedCash,
      isUnusualSpike: totalLiters > 2000,
    };
  }

  return {
    isValid: true,
    error: null,
    totalLiters,
    totalRevenue,
    totalProfit,
    expectedCash,
    isUnusualSpike: totalLiters > 2000,
  };
}

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return idrFormatter.format(Math.round(amount));
}

const decimalFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatQty(qty: number, isDecimal: boolean, unit: string): string {
  const formatted = isDecimal ? decimalFormatter.format(round2(qty)) : String(Math.round(qty));
  return `${formatted} ${unit}`;
}
