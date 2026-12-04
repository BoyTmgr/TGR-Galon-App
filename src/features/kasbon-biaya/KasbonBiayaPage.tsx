import { useState, FormEvent } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { BranchId, OperationalExpense } from '../../types/database';
import { formatRupiah } from '../../domain/calculations';
import { toLocalDateKey } from '../../domain/reports';

export interface UnpaidKasbonItem {
  id: string;
  branch_id: BranchId;
  customer_name: string | null;
  total_revenue: number;
  created_at: string;
  notes?: string | null;
}

export interface AddExpensePayload {
  branchId: BranchId;
  expenseName: string;
  amount: number;
  expenseDate?: string;
  notes?: string;
}

interface KasbonBiayaPageProps {
  unpaidKasbon: UnpaidKasbonItem[];
  expenses: OperationalExpense[];
  onSettleKasbon: (transactionId: string) => Promise<{ error: string | null }>;
  onAddExpense: (payload: AddExpensePayload) => Promise<{ error: string | null }>;
}

const EXPENSE_PRESETS = ['Listrik', 'Gaji Operator', 'Uang Makan', 'Plastik'];

export function KasbonBiayaPage({
  unpaidKasbon,
  expenses,
  onSettleKasbon,
  onAddExpense,
}: KasbonBiayaPageProps) {
  const [tab, setTab] = useState<'kasbon' | 'biaya'>('kasbon');
  const [search, setSearch] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  // Expense form
  const [branchId, setBranchId] = useState<BranchId>(2);
  const [expenseName, setExpenseName] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => toLocalDateKey(new Date().toISOString()));

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const filteredKasbon = unpaidKasbon.filter((k) =>
    !search.trim()
      ? true
      : (k.customer_name ?? '').toLowerCase().includes(search.trim().toLowerCase()),
  );

  const totalUnpaid = unpaidKasbon.reduce((acc, k) => acc + k.total_revenue, 0);

  async function handleConfirmSettle(id: string, name: string | null) {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onSettleKasbon(id);
    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg(`Kasbon ${name ?? 'pelanggan'} berhasil ditandai LUNAS!`);
      setConfirmingId(null);
    }
    setSubmitting(false);
  }

  async function handleExpenseSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || !expenseName.trim() || !(Number(amount) > 0)) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onAddExpense({
      branchId,
      expenseName: expenseName.trim(),
      amount: Number(amount),
      expenseDate,
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg(`Pengeluaran "${expenseName}" berhasil dicatat!`);
      setExpenseName('');
      setAmount('');
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-slate-200 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => {
            setTab('kasbon');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`min-h-[48px] rounded-xl font-bold text-base transition ${
            tab === 'kasbon' ? 'bg-white text-amber-900 shadow' : 'text-slate-700'
          }`}
        >
          Daftar Kasbon ({unpaidKasbon.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('biaya');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`min-h-[48px] rounded-xl font-bold text-base transition ${
            tab === 'biaya' ? 'bg-white text-slate-900 shadow' : 'text-slate-700'
          }`}
        >
          Pengeluaran Usaha
        </button>
      </div>

      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border-2 border-emerald-600 p-4 text-emerald-900 font-bold flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border-2 border-red-500 p-4 text-red-900 font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {tab === 'kasbon' ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-amber-600 text-white p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-100">Total Kasbon Belum Dibayar</p>
              <p className="text-2xl font-extrabold">{formatRupiah(totalUnpaid)}</p>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-amber-700 font-bold text-sm">
              {unpaidKasbon.length} Nota
            </span>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama peminjam kasbon..."
              className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white pl-11 pr-4 text-base"
            />
          </div>

          {filteredKasbon.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center border border-slate-200 text-slate-600 font-semibold">
              Tidak ada kasbon yang belum dibayar.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredKasbon.map((k) => (
                <div
                  key={k.id}
                  className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-extrabold mb-1 ${
                          k.branch_id === 1
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {k.branch_id === 1 ? 'Pertashop' : 'Toko'}
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        {k.customer_name || 'Tanpa Nama'}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {new Date(k.created_at).toLocaleString('id-ID')}
                        {k.notes ? ` • ${k.notes}` : ''}
                      </p>
                    </div>
                    <p className="text-xl font-extrabold text-amber-800">
                      {formatRupiah(k.total_revenue)}
                    </p>
                  </div>

                  {confirmingId === k.id ? (
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleConfirmSettle(k.id, k.customer_name)}
                        className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 text-white font-extrabold text-base"
                      >
                        Ya, Sudah Dibayar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="min-h-[48px] px-4 rounded-xl bg-slate-100 text-slate-800 font-bold"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Tandai Lunas ${k.customer_name ?? ''}`.trim()}
                      onClick={() => setConfirmingId(k.id)}
                      className="w-full min-h-[48px] rounded-xl bg-emerald-700 text-white font-extrabold text-base hover:bg-emerald-800"
                    >
                      Tandai Lunas
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={handleExpenseSubmit}
            className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-4"
          >
            <h3 className="text-xl font-extrabold text-slate-900">Catat Pengeluaran Operasional</h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBranchId(2)}
                className={`min-h-[48px] rounded-xl font-bold border-2 ${
                  branchId === 2
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Beban Toko
              </button>
              <button
                type="button"
                onClick={() => setBranchId(1)}
                className={`min-h-[48px] rounded-xl font-bold border-2 ${
                  branchId === 1
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Beban Pertashop
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {EXPENSE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setExpenseName(preset)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm hover:bg-slate-200"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="expenseName" className="block text-base font-bold text-slate-800 mb-1">
                Nama Pengeluaran
              </label>
              <input
                id="expenseName"
                type="text"
                required
                value={expenseName}
                onChange={(e) => setExpenseName(e.target.value)}
                placeholder="Misal: Listrik, Gaji Operator, Plastik..."
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="expenseAmount"
                  className="block text-base font-bold text-slate-800 mb-1"
                >
                  Nominal Pengeluaran (Rp)
                </label>
                <input
                  id="expenseAmount"
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-lg font-bold"
                />
              </div>

              <div>
                <label
                  htmlFor="expenseDate"
                  className="block text-base font-bold text-slate-800 mb-1"
                >
                  Tanggal Pengeluaran
                </label>
                <input
                  id="expenseDate"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-base"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !expenseName.trim() || !(Number(amount) > 0)}
              className="w-full min-h-[54px] rounded-2xl bg-slate-900 text-white text-lg font-extrabold disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
            </button>
          </form>

          {expenses.length > 0 && (
            <div className="rounded-2xl bg-white p-4 border border-slate-200 space-y-2">
              <h4 className="text-base font-extrabold text-slate-800">Riwayat Pengeluaran Terbaru</h4>
              <div className="divide-y divide-slate-100">
                {expenses.slice(0, 15).map((exp) => (
                  <div key={exp.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{exp.expense_name}</p>
                      <p className="text-xs font-semibold text-slate-500">
                        {exp.branch_id === 1 ? 'Pertashop' : 'Toko'} • {exp.expense_date}
                      </p>
                    </div>
                    <p className="font-extrabold text-red-700">{formatRupiah(exp.amount)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
