export type BranchId = 1 | 2;

export type ProductCategory =
  | 'BBM_RESMI'
  | 'BBM_ECERAN'
  | 'LPG_GALON'
  | 'OLI'
  | 'SPAREPART'
  | 'ALAT_TANI'
  | 'LAINNYA';

export type PaymentMethod = 'TUNAI' | 'QRIS' | 'TRANSFER' | 'KASBON' | 'SHIFT_REKAP';

export type PaymentStatus = 'LUNAS' | 'BELUM_LUNAS' | 'BATAL';

export interface Branch {
  id: BranchId;
  name: string;
  description: string | null;
}

export interface Product {
  id: string;
  branch_id: BranchId;
  name: string;
  category: ProductCategory | string;
  unit: string;
  is_decimal: boolean;
  stock: number;
  current_cost_price: number;
  selling_price: number;
  min_stock_alert: number;
  is_active: boolean;
  updated_at?: string;
}

export interface StockPurchase {
  id: string;
  branch_id: BranchId;
  product_id: string;
  quantity: number;
  unit_cost_price: number;
  total_cost: number;
  previous_stock: number;
  new_weighted_cost: number;
  supplier_note: string | null;
  purchased_at: string;
}

export interface ShiftLog {
  id: string;
  branch_id: BranchId;
  product_id: string;
  meter_start: number;
  meter_end: number;
  total_liters: number;
  unit_cost_at_shift: number;
  selling_price_at_shift: number;
  total_revenue: number;
  total_profit: number;
  cash_amount: number;
  qris_amount: number;
  transfer_amount: number;
  kasbon_amount: number;
  physical_cash_counted: number | null;
  notes: string | null;
  created_at: string;
}

export interface TransactionDetail {
  id: string;
  transaction_id: string;
  product_id: string;
  quantity: number;
  cost_price_at_sale: number;
  selling_price_at_sale: number;
  subtotal_revenue: number;
  subtotal_profit: number;
}

export interface Transaction {
  id: string;
  branch_id: BranchId;
  shift_log_id: string | null;
  total_revenue: number;
  total_profit: number;
  payment_method: PaymentMethod | string;
  payment_status: PaymentStatus;
  customer_name: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface OperationalExpense {
  id: string;
  branch_id: BranchId;
  expense_name: string;
  amount: number;
  notes?: string | null;
  expense_date: string;
  created_at?: string;
}

export interface StockAdjustment {
  id: string;
  branch_id: BranchId;
  product_id: string;
  old_stock: number;
  new_stock: number;
  difference: number;
  reason: string;
  created_at: string;
}

export interface SaleCartItemInput {
  product_id: string;
  quantity: number;
  selling_price?: number;
}

export interface ShiftKasbonItemInput {
  customer_name: string;
  amount: number;
}
