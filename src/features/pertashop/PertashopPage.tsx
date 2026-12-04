import { useState, useEffect, FormEvent } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { PaymentMethod, Product, ShiftKasbonItemInput } from '../../types/database';
import {
  calculatePertashopShiftPreview,
  formatQty,
  formatRupiah,
  litersToRupiah,
  rupiahToLiters,
} from '../../domain/calculations';

export interface SubmitShiftPayload {
  productId: string;
  meterStart: number;
  meterEnd: number;
  qrisAmount: number;
  transferAmount: number;
  notes?: string;
  kasbonItems: ShiftKasbonItemInput[];
}

export interface SubmitQuickSalePayload {
  productId: string;
  quantity: number;
  paymentMethod: PaymentMethod;
  customerName?: string;
  notes?: string;
}

interface PertashopPageProps {
  product: Product | undefined;
  lastMeterEnd: number;
  onSubmitShift: (payload: SubmitShiftPayload) => Promise<{ error: string | null }>;
  onSubmitQuickSale: (payload: SubmitQuickSalePayload) => Promise<{ error: string | null }>;
}

const QUICK_NOMINALS = [15000, 20000, 50000, 100000];

export function PertashopPage({
  product,
  lastMeterEnd,
  onSubmitShift,
  onSubmitQuickSale,
}: PertashopPageProps) {
  const [mode, setMode] = useState<'shift' | 'quick'>('shift');

  // Shift Totalizer state
  const [meterStart, setMeterStart] = useState(String(lastMeterEnd));
  const [meterEnd, setMeterEnd] = useState('');
  const [qrisAmount, setQrisAmount] = useState('0');
  const [transferAmount, setTransferAmount] = useState('0');
  const [kasbonRows, setKasbonRows] = useState<{ customer_name: string; amount: string }[]>([]);
  const [notes, setNotes] = useState('');
  const [confirmSpike, setConfirmSpike] = useState(false);

  // Quick Retail state
  const [quickRp, setQuickRp] = useState('');
  const [quickLiters, setQuickLiters] = useState('');
  const [quickPayment, setQuickPayment] = useState<PaymentMethod>('TUNAI');
  const [quickCustomer, setQuickCustomer] = useState('');

  // Shared feedback
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!meterEnd) {
      setMeterStart(String(lastMeterEnd));
    }
  }, [lastMeterEnd, meterEnd]);

  if (!product) {
    return (
      <div className="rounded-2xl bg-white p-6 border-2 border-amber-400 text-slate-800">
        <p className="text-lg font-bold">Produk BBM Pertashop belum tersedia.</p>
        <p className="mt-1 text-base">Silakan tambahkan produk Pertamax pada menu Stok terlebih dahulu.</p>
      </div>
    );
  }

  const parsedStart = Number(meterStart) || 0;
  const parsedEnd = Number(meterEnd) || 0;
  const parsedQris = Number(qrisAmount) || 0;
  const parsedTransfer = Number(transferAmount) || 0;
  const kasbonTotal = kasbonRows.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

  const hasInvalidKasbonRow = kasbonRows.some(
    (r) => (Number(r.amount) || 0) > 0 && !r.customer_name.trim(),
  );

  const preview = calculatePertashopShiftPreview({
    meterStart: parsedStart,
    meterEnd: parsedEnd,
    sellingPrice: product.selling_price,
    costPrice: product.current_cost_price,
    qrisAmount: parsedQris,
    transferAmount: parsedTransfer,
    kasbonTotal,
  });

  const canSubmitShift =
    preview.isValid &&
    !hasInvalidKasbonRow &&
    (!preview.isUnusualSpike || confirmSpike) &&
    !submitting;

  async function handleShiftSubmit(e: FormEvent) {
    e.preventDefault();
    if (!product || !canSubmitShift) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const validKasbon: ShiftKasbonItemInput[] = kasbonRows
      .filter((r) => (Number(r.amount) || 0) > 0)
      .map((r) => ({
        customer_name: r.customer_name.trim(),
        amount: Number(r.amount),
      }));

    const { error } = await onSubmitShift({
      productId: product.id,
      meterStart: parsedStart,
      meterEnd: parsedEnd,
      qrisAmount: parsedQris,
      transferAmount: parsedTransfer,
      notes: notes.trim() || undefined,
      kasbonItems: validKasbon,
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg('Rekap shift Pertashop berhasil disimpan!');
      setMeterStart(String(parsedEnd));
      setMeterEnd('');
      setQrisAmount('0');
      setTransferAmount('0');
      setKasbonRows([]);
      setNotes('');
      setConfirmSpike(false);
    }
    setSubmitting(false);
  }

  function handleQuickNominal(rp: number) {
    if (!product) return;
    setQuickRp(String(rp));
    setQuickLiters(String(rupiahToLiters(rp, product.selling_price)));
  }

  async function handleQuickSubmit(e: FormEvent) {
    e.preventDefault();
    if (!product || submitting) return;
    const qty = Number(quickLiters) || 0;
    if (qty <= 0) return;
    if (quickPayment === 'KASBON' && !quickCustomer.trim()) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onSubmitQuickSale({
      productId: product.id,
      quantity: qty,
      paymentMethod: quickPayment,
      customerName: quickPayment === 'KASBON' ? quickCustomer.trim() : undefined,
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg('Penjualan eceran Pertamax berhasil dicatat!');
      setQuickRp('');
      setQuickLiters('');
      setQuickCustomer('');
      setQuickPayment('TUNAI');
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Info Tangki & Harga */}
      <div className="rounded-2xl bg-blue-700 text-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-blue-100">BBM Resmi Pertashop</p>
          <h2 className="text-2xl font-extrabold">{product.name}</h2>
          <p className="text-base font-medium text-blue-100">
            Harga Jual: {formatRupiah(product.selling_price)} / {product.unit}
          </p>
        </div>
        <div className="bg-blue-800 rounded-xl px-4 py-2 text-right">
          <p className="text-xs uppercase tracking-wide text-blue-200">Sisa Stok Tangki</p>
          <p className="text-xl font-extrabold">{formatQty(product.stock, true, product.unit)}</p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-slate-200 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => {
            setMode('shift');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`min-h-[48px] rounded-xl font-bold text-base transition ${
            mode === 'shift' ? 'bg-white text-blue-800 shadow' : 'text-slate-700'
          }`}
        >
          Rekap Shift Totalizer
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('quick');
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className={`min-h-[48px] rounded-xl font-bold text-base transition ${
            mode === 'quick' ? 'bg-white text-blue-800 shadow' : 'text-slate-700'
          }`}
        >
          Input Eceran Cepat
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border-2 border-red-500 p-4 text-red-900 font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border-2 border-emerald-600 p-4 text-emerald-900 font-bold flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {mode === 'shift' ? (
        <form onSubmit={handleShiftSubmit} className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="meterStart" className="block text-base font-bold text-slate-800 mb-1">
                Meteran Awal (Liter)
              </label>
              <input
                id="meterStart"
                type="number"
                step="0.01"
                required
                value={meterStart}
                onChange={(e) => setMeterStart(e.target.value)}
                className="w-full min-h-[54px] rounded-xl border-2 border-slate-300 px-4 text-xl font-bold focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="meterEnd" className="block text-base font-bold text-slate-800 mb-1">
                Meteran Akhir (Liter)
              </label>
              <input
                id="meterEnd"
                type="number"
                step="0.01"
                required
                value={meterEnd}
                onChange={(e) => setMeterEnd(e.target.value)}
                placeholder="Ketik angka akhir dispenser"
                className="w-full min-h-[54px] rounded-xl border-2 border-blue-400 px-4 text-xl font-bold focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="qrisAmount" className="block text-base font-semibold text-slate-800 mb-1">
                Uang Masuk QRIS (Rp)
              </label>
              <input
                id="qrisAmount"
                type="number"
                min="0"
                value={qrisAmount}
                onChange={(e) => setQrisAmount(e.target.value)}
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-lg focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="transferAmount" className="block text-base font-semibold text-slate-800 mb-1">
                Uang Masuk Transfer (Rp)
              </label>
              <input
                id="transferAmount"
                type="number"
                min="0"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-lg focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Kasbon Shift */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-slate-800">Kasbon Selama Shift (Jika Ada)</span>
              <button
                type="button"
                onClick={() =>
                  setKasbonRows((rows) => [...rows, { customer_name: '', amount: '' }])
                }
                className="min-h-[44px] px-3 rounded-xl bg-amber-100 text-amber-900 font-bold flex items-center gap-1.5 hover:bg-amber-200"
              >
                <Plus className="w-5 h-5" />
                <span>Tambah Peminjam Kasbon</span>
              </button>
            </div>

            {kasbonRows.map((row, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="Nama peminjam"
                  value={row.customer_name}
                  onChange={(e) =>
                    setKasbonRows((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, customer_name: e.target.value } : r)),
                    )
                  }
                  className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Nominal Rp"
                  value={row.amount}
                  onChange={(e) =>
                    setKasbonRows((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, amount: e.target.value } : r)),
                    )
                  }
                  className="w-36 min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base font-semibold"
                />
                <button
                  type="button"
                  aria-label="Hapus baris kasbon"
                  onClick={() => setKasbonRows((rows) => rows.filter((_, i) => i !== idx))}
                  className="min-h-[48px] px-3 rounded-xl bg-red-50 text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Ringkasan Otomatis */}
          <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2">
            <div className="flex justify-between text-base">
              <span className="text-slate-300">Total Liter Keluar:</span>
              <span className="font-extrabold text-lg">
                {preview.isValid ? formatQty(preview.totalLiters, true, 'Liter') : '0 Liter'}
              </span>
            </div>
            <div className="flex justify-between text-base">
              <span className="text-slate-300">Total Penjualan (Omzet):</span>
              <span className="font-bold">{formatRupiah(preview.totalRevenue)}</span>
            </div>
            <div className="border-t border-slate-700 pt-2 flex justify-between items-center">
              <span className="text-base font-bold text-emerald-300">Uang Tunai Wajib di Laci:</span>
              <span className="text-2xl font-extrabold text-emerald-400">
                {formatRupiah(Math.max(0, preview.expectedCash))}
              </span>
            </div>
          </div>

          {meterEnd !== '' && preview.error && (
            <p className="text-red-700 font-bold text-base">{preview.error}</p>
          )}

          {preview.isUnusualSpike && (
            <label className="flex items-start gap-3 rounded-xl bg-amber-50 border-2 border-amber-500 p-4 text-amber-950 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={confirmSpike}
                onChange={(e) => setConfirmSpike(e.target.checked)}
                className="mt-1 w-5 h-5"
              />
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700" />
                Angka liter keluar sangat besar ({formatQty(preview.totalLiters, true, 'Liter')}). Centang jika angka meteran memang benar.
              </span>
            </label>
          )}

          <div>
            <label htmlFor="shiftNotes" className="block text-base font-semibold text-slate-700 mb-1">
              Catatan Shift (Opsional)
            </label>
            <input
              id="shiftNotes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Shift Sore / Nama Operator"
              className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-4 text-base"
            />
          </div>

          <button
            type="submit"
            disabled={!canSubmitShift}
            className="w-full min-h-[58px] rounded-2xl bg-blue-700 text-white text-xl font-extrabold hover:bg-blue-800 disabled:opacity-50"
          >
            {submitting ? 'Sedang Menyimpan...' : 'Simpan Rekap Shift'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleQuickSubmit} className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-5">
          <p className="text-sm text-slate-600 font-medium">
            Gunakan menu ini hanya jika ingin mencatat pembelian Pertamax eceran di luar rekap totalizer shift.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUICK_NOMINALS.map((nom) => (
              <button
                key={nom}
                type="button"
                onClick={() => handleQuickNominal(nom)}
                className="min-h-[52px] rounded-xl border-2 border-blue-600 bg-blue-50 text-blue-900 font-extrabold text-base hover:bg-blue-100"
              >
                {formatRupiah(nom)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="quickRp" className="block text-base font-bold text-slate-800 mb-1">
                Nominal Pembelian (Rp)
              </label>
              <input
                id="quickRp"
                type="number"
                min="0"
                value={quickRp}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuickRp(val);
                  setQuickLiters(
                    val ? String(rupiahToLiters(Number(val), product.selling_price)) : '',
                  );
                }}
                className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 text-xl font-bold"
              />
            </div>
            <div>
              <label htmlFor="quickLiters" className="block text-base font-bold text-slate-800 mb-1">
                Jumlah Liter Otomatis
              </label>
              <input
                id="quickLiters"
                type="number"
                step="0.01"
                min="0"
                value={quickLiters}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuickLiters(val);
                  setQuickRp(
                    val ? String(litersToRupiah(Number(val), product.selling_price)) : '',
                  );
                }}
                className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 text-xl font-bold"
              />
            </div>
          </div>

          {Number(quickLiters) > 0 && (
            <div className="rounded-xl bg-blue-50 p-3 text-blue-950 font-bold text-lg text-center">
              Terhitung: {formatQty(Number(quickLiters), true, 'Liter')} ({formatRupiah(Number(quickRp) || 0)})
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            {(['TUNAI', 'QRIS', 'TRANSFER', 'KASBON'] as PaymentMethod[]).map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setQuickPayment(pm)}
                className={`min-h-[48px] rounded-xl font-bold text-sm border-2 ${
                  quickPayment === pm
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>

          {quickPayment === 'KASBON' && (
            <div>
              <label htmlFor="quickCustomer" className="block text-base font-bold text-slate-800 mb-1">
                Nama Pelanggan Kasbon
              </label>
              <input
                id="quickCustomer"
                type="text"
                required
                value={quickCustomer}
                onChange={(e) => setQuickCustomer(e.target.value)}
                className="w-full min-h-[50px] rounded-xl border-2 border-amber-500 px-4 text-lg"
                placeholder="Wajib isi nama peminjam"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              !(Number(quickLiters) > 0) ||
              (quickPayment === 'KASBON' && !quickCustomer.trim())
            }
            className="w-full min-h-[56px] rounded-2xl bg-blue-700 text-white text-xl font-extrabold disabled:opacity-50"
          >
            {submitting ? 'Sedang Menyimpan...' : 'Simpan Penjualan Eceran'}
          </button>
        </form>
      )}
    </div>
  );
}
