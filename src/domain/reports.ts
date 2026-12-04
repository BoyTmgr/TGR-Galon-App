import { BranchId, PaymentStatus } from '../types/database';

export interface ReportTransactionItem {
  category: string;
  product_name?: string;
  quantity?: number;
  subtotal_revenue: number;
  subtotal_profit: number;
}

export interface ReportTransaction {
  id: string;
  branch_id: BranchId;
  total_revenue: number;
  total_profit: number;
  payment_method: string;
  payment_status: PaymentStatus;
  customer_name: string | null;
  notes?: string | null;
  created_at: string;
  details: ReportTransactionItem[];
}

export interface ReportExpense {
  id: string;
  branch_id: BranchId;
  expense_name: string;
  amount: number;
  expense_date?: string;
  notes?: string | null;
}

export interface BranchMetrics {
  revenue: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  cashReceived: number;
  unpaidKasbon: number;
  bbmEceranRevenue: number;
  retailGoodsRevenue: number;
}

function emptyMetrics(): BranchMetrics {
  return {
    revenue: 0,
    cogs: 0,
    grossProfit: 0,
    expenses: 0,
    netProfit: 0,
    cashReceived: 0,
    unpaidKasbon: 0,
    bbmEceranRevenue: 0,
    retailGoodsRevenue: 0,
  };
}

export function toLocalDateKey(isoOrDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    return isoOrDate;
  }
  const d = new Date(isoOrDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function filterByDateRange<
  T extends { created_at: string },
  E extends { expense_date?: string; created_at?: string },
>(transactions: T[], expenses: E[], startDate: string, endDate: string) {
  const filteredTransactions = transactions.filter((tx) => {
    const key = toLocalDateKey(tx.created_at);
    return key >= startDate && key <= endDate;
  });

  const filteredExpenses = expenses.filter((exp) => {
    const raw = exp.expense_date ?? exp.created_at;
    if (!raw) return true;
    const key = toLocalDateKey(raw);
    return key >= startDate && key <= endDate;
  });

  return { transactions: filteredTransactions, expenses: filteredExpenses };
}

export function buildFinancialSummary(
  transactions: ReportTransaction[],
  expenses: ReportExpense[],
) {
  const pertashop = emptyMetrics();
  const toko = emptyMetrics();

  for (const tx of transactions) {
    if (tx.payment_status === 'BATAL') continue;
    const target = tx.branch_id === 1 ? pertashop : toko;
    target.revenue += tx.total_revenue;
    target.grossProfit += tx.total_profit;
    target.cogs += tx.total_revenue - tx.total_profit;

    if (tx.payment_status === 'LUNAS') {
      target.cashReceived += tx.total_revenue;
    } else if (tx.payment_status === 'BELUM_LUNAS') {
      target.unpaidKasbon += tx.total_revenue;
    }

    if (tx.branch_id === 2) {
      for (const d of tx.details) {
        if (d.category === 'BBM_ECERAN') {
          target.bbmEceranRevenue += d.subtotal_revenue;
        } else {
          target.retailGoodsRevenue += d.subtotal_revenue;
        }
      }
    }
  }

  for (const exp of expenses) {
    const target = exp.branch_id === 1 ? pertashop : toko;
    target.expenses += exp.amount;
  }

  pertashop.netProfit = pertashop.grossProfit - pertashop.expenses;
  toko.netProfit = toko.grossProfit - toko.expenses;

  const combined: BranchMetrics = {
    revenue: pertashop.revenue + toko.revenue,
    cogs: pertashop.cogs + toko.cogs,
    grossProfit: pertashop.grossProfit + toko.grossProfit,
    expenses: pertashop.expenses + toko.expenses,
    netProfit: pertashop.netProfit + toko.netProfit,
    cashReceived: pertashop.cashReceived + toko.cashReceived,
    unpaidKasbon: pertashop.unpaidKasbon + toko.unpaidKasbon,
    bbmEceranRevenue: toko.bbmEceranRevenue,
    retailGoodsRevenue: toko.retailGoodsRevenue,
  };

  return { pertashop, toko, combined };
}

export function transactionsToCsv(transactions: ReportTransaction[]): string {
  const header = [
    'Waktu',
    'Unit Usaha',
    'Metode Bayar',
    'Status',
    'Pelanggan',
    'Uang Masuk (Omzet)',
    'Modal Barang (HPP)',
    'Untung Kotor',
  ];

  const rows = transactions
    .filter((tx) => tx.payment_status !== 'BATAL')
    .map((tx) => [
      new Date(tx.created_at).toLocaleString('id-ID'),
      tx.branch_id === 1 ? 'Pertashop' : 'Toko',
      tx.payment_method,
      tx.payment_status,
      tx.customer_name ?? '-',
      tx.total_revenue,
      tx.total_revenue - tx.total_profit,
      tx.total_profit,
    ]);

  const lines = [header, ...rows].map((cols) =>
    cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'),
  );

  return '\uFEFF' + lines.join('\r\n');
}
