import { useState } from 'react';
import { Download, RotateCcw, CheckCircle2 } from 'lucide-react';
import {
  buildFinancialSummary,
  filterByDateRange,
  ReportExpense,
  ReportTransaction,
  toLocalDateKey,
  transactionsToCsv,
} from '../../domain/reports';
import { formatRupiah } from '../../domain/calculations';

interface LaporanPageProps {
  transactions: ReportTransaction[];
  expenses: ReportExpense[];
  onVoidTransaction: (transactionId: string) => Promise<{ error: string | null }>;
}

type DatePreset = 'today' | 'yesterday' | 'month' | 'custom';
type ReportTab = 'combined' | 'pertashop' | 'toko';

function getPresetBounds(preset: DatePreset, customStart: string, customEnd: string) {
  const now = new Date();
  const today = toLocalDateKey(now.toISOString());

  if (preset === 'today') {
    return { start: today, end: today };
  }
  if (preset === 'yesterday') {
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    const yKey = toLocalDateKey(y.toISOString());
    return { start: yKey, end: yKey };
  }
  if (preset === 'month') {
    const first = `${today.slice(0, 7)}-01`;
    return { start: first, end: today };
  }
  return { start: customStart || today, end: customEnd || today };
}

export function LaporanPage({
  transactions,
  expenses,
  onVoidTransaction,
}: LaporanPageProps) {
  const todayKey = toLocalDateKey(new Date().toISOString());
  const [preset, setPreset] = useState<DatePreset>('today');
  const [customStart, setCustomStart] = useState(todayKey);
  const [customEnd, setCustomEnd] = useState(todayKey);
  const [activeTab, setActiveTab] = useState<ReportTab>('combined');
  const [confirmVoidId, setConfirmVoidId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const bounds = getPresetBounds(preset, customStart, customEnd);
  const filtered = filterByDateRange(transactions, expenses, bounds.start, bounds.end);
  const summary = buildFinancialSummary(filtered.transactions, filtered.expenses);

  const currentMetrics =
    activeTab === 'pertashop'
      ? summary.pertashop
      : activeTab === 'toko'
        ? summary.toko
        : summary.combined;

  const visibleTransactions = filtered.transactions.filter((tx) => {
    if (activeTab === 'pertashop') return tx.branch_id === 1;
    if (activeTab === 'toko') return tx.branch_id === 2;
    return true;
  });

  function handleDownloadCsv() {
    const csv = transactionsToCsv(visibleTransactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-usaha-${bounds.start}-sd-${bounds.end}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleVoid(txId: string) {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onVoidTransaction(txId);
    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg('Transaksi berhasil dibatalkan dan stok barang dikembalikan.');
      setConfirmVoidId(null);
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Filter Tanggal */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'today', label: 'Hari Ini' },
              { id: 'yesterday', label: 'Kemarin' },
              { id: 'month', label: 'Bulan Ini' },
              { id: 'custom', label: 'Pilih Tanggal' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`min-h-[44px] rounded-xl font-bold text-sm border-2 ${
                preset === p.id
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="startDate" className="block text-xs font-bold text-slate-600 mb-1">
                Dari Tanggal
              </label>
              <input
                id="startDate"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-xs font-bold text-slate-600 mb-1">
                Sampai Tanggal
              </label>
              <input
                id="endDate"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3 text-base"
              />
            </div>
          </div>
        )}
      </div>

      {/* 3 Tab Laporan */}
      <div className="grid grid-cols-3 gap-2 bg-slate-200 p-1.5 rounded-2xl">
        <button
          type="button"
          aria-label="Tab Gabungan"
          onClick={() => setActiveTab('combined')}
          className={`min-h-[48px] rounded-xl font-extrabold text-sm sm:text-base transition ${
            activeTab === 'combined' ? 'bg-white text-indigo-800 shadow' : 'text-slate-700'
          }`}
        >
          Gabungan
        </button>
        <button
          type="button"
          aria-label="Tab Pertashop"
          onClick={() => setActiveTab('pertashop')}
          className={`min-h-[48px] rounded-xl font-extrabold text-sm sm:text-base transition ${
            activeTab === 'pertashop' ? 'bg-white text-blue-800 shadow' : 'text-slate-700'
          }`}
        >
          Pertashop
        </button>
        <button
          type="button"
          aria-label="Tab Toko"
          onClick={() => setActiveTab('toko')}
          className={`min-h-[48px] rounded-xl font-extrabold text-sm sm:text-base transition ${
            activeTab === 'toko' ? 'bg-white text-emerald-800 shadow' : 'text-slate-700'
          }`}
        >
          Toko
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

      {/* Kartu Untung Bersih */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-md space-y-3">
        <div>
          <p className="text-sm font-bold text-slate-300 uppercase tracking-wide">
            Untung Bersih ({activeTab === 'combined' ? 'Semua Usaha' : activeTab === 'pertashop' ? 'Pertashop' : 'Toko'})
          </p>
          <p
            className={`text-3xl font-extrabold mt-1 ${
              currentMetrics.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatRupiah(currentMetrics.netProfit)}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-700 text-sm">
          <div>
            <p className="text-slate-400">Uang Masuk</p>
            <p className="font-bold text-base text-white">{formatRupiah(currentMetrics.revenue)}</p>
          </div>
          <div>
            <p className="text-slate-400">Modal Barang</p>
            <p className="font-bold text-base text-slate-200">{formatRupiah(currentMetrics.cogs)}</p>
          </div>
          <div>
            <p className="text-slate-400">Pengeluaran</p>
            <p className="font-bold text-base text-red-300">
              {formatRupiah(currentMetrics.expenses)}
            </p>
          </div>
        </div>
      </div>

      {/* Pemisahan Kas Diterima vs Kasbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 border border-slate-200">
          <p className="text-sm font-semibold text-slate-600">Sudah Diterima (Tunai/QRIS/Transfer)</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">
            {formatRupiah(currentMetrics.cashReceived)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200">
          <p className="text-sm font-semibold text-slate-600">Masih Kasbon (Belum Dibayar)</p>
          <p className="text-xl font-extrabold text-amber-700 mt-1">
            {formatRupiah(currentMetrics.unpaidKasbon)}
          </p>
        </div>
      </div>

      {/* Rincian Khusus Tab Toko */}
      {activeTab === 'toko' && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-bold text-emerald-800 uppercase">Omzet BBM Eceran</p>
            <p className="text-lg font-extrabold text-emerald-950">
              {formatRupiah(currentMetrics.bbmEceranRevenue)}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-800 uppercase">Omzet Barang Toko</p>
            <p className="text-lg font-extrabold text-emerald-950">
              {formatRupiah(currentMetrics.retailGoodsRevenue)}
            </p>
          </div>
        </div>
      )}

      {/* Tombol Export Excel/CSV */}
      <button
        type="button"
        onClick={handleDownloadCsv}
        className="w-full min-h-[52px] rounded-2xl bg-indigo-700 text-white text-lg font-extrabold flex items-center justify-center gap-2 hover:bg-indigo-800"
      >
        <Download className="w-5 h-5" />
        <span>Unduh Laporan Excel (CSV)</span>
      </button>

      {/* Riwayat Transaksi + Batalkan Struk Salah Ketik */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 space-y-3">
        <h3 className="text-lg font-extrabold text-slate-900">
          Riwayat Transaksi ({visibleTransactions.filter((t) => t.payment_status !== 'BATAL').length} Aktif)
        </h3>

        {visibleTransactions.length === 0 ? (
          <p className="text-slate-600 text-center py-4 font-medium">
            Belum ada transaksi pada tanggal ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {visibleTransactions.map((tx) => (
              <div key={tx.id} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-extrabold ${
                          tx.branch_id === 1
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {tx.branch_id === 1 ? 'Pertashop' : 'Toko'}
                      </span>
                      <span className="text-xs font-bold text-slate-600">
                        {tx.payment_method} • {tx.payment_status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      {new Date(tx.created_at).toLocaleString('id-ID')}
                      {tx.customer_name ? ` • ${tx.customer_name}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-lg font-extrabold ${
                        tx.payment_status === 'BATAL'
                          ? 'line-through text-slate-400'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatRupiah(tx.total_revenue)}
                    </p>
                    {tx.payment_status !== 'BATAL' && (
                      <p className="text-xs font-bold text-emerald-700">
                        Untung: {formatRupiah(tx.total_profit)}
                      </p>
                    )}
                  </div>
                </div>

                {tx.payment_status !== 'BATAL' && (
                  <div>
                    {confirmVoidId === tx.id ? (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleVoid(tx.id)}
                          className="min-h-[42px] px-3 rounded-xl bg-red-700 text-white font-bold text-sm"
                        >
                          Ya, Batalkan & Kembalikan Stok
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmVoidId(null)}
                          className="min-h-[42px] px-3 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm"
                        >
                          Tidak Jadi
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmVoidId(tx.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-red-50 text-red-700 font-bold text-xs flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Batalkan</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
