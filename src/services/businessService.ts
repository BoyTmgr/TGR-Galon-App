import { supabase } from '../lib/supabase';
import {
  BranchId,
  OperationalExpense,
  PaymentMethod,
  Product,
  SaleCartItemInput,
  ShiftKasbonItemInput,
} from '../types/database';
import { ReportTransaction, toLocalDateKey } from '../domain/reports';

export function translateServiceError(err: unknown): string {
  const rawMessage =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message: unknown }).message)
      : String(err ?? '');

  if (
    /failed to fetch|networkerror|network request failed|load failed|fetch/i.test(rawMessage)
  ) {
    return 'Koneksi internet terganggu, isian Anda masih aman. Silakan tekan Simpan sekali lagi.';
  }

  if (/invalid login credentials/i.test(rawMessage)) {
    return 'Email atau kata sandi salah. Silakan periksa kembali.';
  }

  if (/permission denied for (table|schema|sequence|function)/i.test(rawMessage)) {
    return 'Izin akses tabel database belum diberikan ke role authenticated. Silakan jalankan file supabase/migrations/003_grant_authenticated_permissions.sql di Supabase SQL Editor lalu klik Muat Ulang.';
  }

  return rawMessage || 'Terjadi kendala teknis. Silakan coba sekali lagi.';
}

function normalizeProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    branch_id: Number(row.branch_id) as BranchId,
    name: String(row.name),
    category: String(row.category),
    unit: String(row.unit),
    is_decimal: Boolean(row.is_decimal),
    stock: Number(row.stock ?? 0),
    current_cost_price: Number(row.current_cost_price ?? 0),
    selling_price: Number(row.selling_price ?? 0),
    min_stock_alert: Number(row.min_stock_alert ?? 0),
    is_active: row.is_active !== false,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function fetchAllAppData() {
  const [productsRes, shiftRes, txRes, expensesRes] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('branch_id', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('shift_logs')
      .select('meter_end')
      .eq('branch_id', 1)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('transactions')
      .select(
        'id, branch_id, total_revenue, total_profit, payment_method, payment_status, customer_name, notes, created_at, transaction_details(quantity, subtotal_revenue, subtotal_profit, products(name, category))',
      )
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('operational_expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .limit(300),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (shiftRes.error) throw shiftRes.error;
  if (txRes.error) throw txRes.error;
  if (expensesRes.error) throw expensesRes.error;

  const products = (productsRes.data ?? []).map((r) =>
    normalizeProduct(r as Record<string, unknown>),
  );

  const lastMeterEnd =
    shiftRes.data && shiftRes.data.length > 0 ? Number(shiftRes.data[0].meter_end ?? 0) : 0;

  const transactions: ReportTransaction[] = (txRes.data ?? []).map((tx: Record<string, unknown>) => {
    const rawDetails = Array.isArray(tx.transaction_details) ? tx.transaction_details : [];
    return {
      id: String(tx.id),
      branch_id: Number(tx.branch_id) as BranchId,
      total_revenue: Number(tx.total_revenue ?? 0),
      total_profit: Number(tx.total_profit ?? 0),
      payment_method: String(tx.payment_method),
      payment_status: String(tx.payment_status) as ReportTransaction['payment_status'],
      customer_name: tx.customer_name ? String(tx.customer_name) : null,
      notes: tx.notes ? String(tx.notes) : null,
      created_at: String(tx.created_at),
      details: rawDetails.map((d: Record<string, unknown>) => {
        const prod = (d.products ?? {}) as Record<string, unknown>;
        return {
          category: String(prod.category ?? 'LAINNYA'),
          product_name: prod.name ? String(prod.name) : undefined,
          quantity: Number(d.quantity ?? 0),
          subtotal_revenue: Number(d.subtotal_revenue ?? 0),
          subtotal_profit: Number(d.subtotal_profit ?? 0),
        };
      }),
    };
  });

  const expenses: OperationalExpense[] = (expensesRes.data ?? []).map(
    (e: Record<string, unknown>) => ({
      id: String(e.id),
      branch_id: Number(e.branch_id) as BranchId,
      expense_name: String(e.expense_name),
      amount: Number(e.amount ?? 0),
      notes: e.notes ? String(e.notes) : null,
      expense_date: String(e.expense_date),
    }),
  );

  return { products, lastMeterEnd, transactions, expenses };
}

export async function submitSaleRpc(params: {
  branchId: BranchId;
  paymentMethod: PaymentMethod;
  items: SaleCartItemInput[];
  customerName?: string;
  notes?: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('record_sale', {
    p_branch_id: params.branchId,
    p_payment_method: params.paymentMethod,
    p_items: params.items,
    p_customer_name: params.customerName ?? null,
    p_notes: params.notes ?? null,
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function submitPertashopShiftRpc(params: {
  productId: string;
  meterStart: number;
  meterEnd: number;
  qrisAmount: number;
  transferAmount: number;
  physicalCashCounted?: number | null;
  notes?: string;
  kasbonItems: ShiftKasbonItemInput[];
}): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('record_pertashop_shift', {
    p_product_id: params.productId,
    p_meter_start: params.meterStart,
    p_meter_end: params.meterEnd,
    p_qris_amount: params.qrisAmount,
    p_transfer_amount: params.transferAmount,
    p_physical_cash_counted: params.physicalCashCounted ?? null,
    p_notes: params.notes ?? null,
    p_kasbon_items: params.kasbonItems,
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function submitStockPurchaseRpc(params: {
  productId: string;
  quantity: number;
  unitCostPrice: number;
  newSellingPrice?: number | null;
  supplierNote?: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('record_stock_purchase', {
    p_product_id: params.productId,
    p_quantity: params.quantity,
    p_unit_cost_price: params.unitCostPrice,
    p_new_selling_price: params.newSellingPrice ?? null,
    p_supplier_note: params.supplierNote ?? null,
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function saveProductItem(
  product: Omit<Product, 'id' | 'is_active'> & { id?: string },
): Promise<{ error: string | null }> {
  const payload = {
    branch_id: product.branch_id,
    name: product.name.trim(),
    category: product.category,
    unit: product.unit.trim(),
    is_decimal: product.is_decimal,
    stock: product.stock,
    current_cost_price: product.current_cost_price,
    selling_price: product.selling_price,
    min_stock_alert: product.min_stock_alert,
    updated_at: new Date().toISOString(),
  };

  const { error } = product.id
    ? await supabase.from('products').update(payload).eq('id', product.id)
    : await supabase.from('products').insert(payload);

  return { error: error ? translateServiceError(error) : null };
}

export async function settleKasbonRpc(transactionId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('settle_kasbon', {
    p_transaction_id: transactionId,
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function addOperationalExpense(params: {
  branchId: BranchId;
  expenseName: string;
  amount: number;
  notes?: string;
  expenseDate?: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from('operational_expenses').insert({
    branch_id: params.branchId,
    expense_name: params.expenseName.trim(),
    amount: params.amount,
    notes: params.notes ?? null,
    expense_date: params.expenseDate ?? toLocalDateKey(new Date().toISOString()),
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function adjustStockRpc(params: {
  productId: string;
  newStock: number;
  reason: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('adjust_stock', {
    p_product_id: params.productId,
    p_new_stock: params.newStock,
    p_reason: params.reason,
  });
  return { error: error ? translateServiceError(error) : null };
}

export async function voidTransactionRpc(transactionId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('void_transaction', {
    p_transaction_id: transactionId,
  });
  return { error: error ? translateServiceError(error) : null };
}
