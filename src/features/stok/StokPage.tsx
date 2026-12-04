import { useState, FormEvent } from 'react';
import { Plus, PackagePlus, SlidersHorizontal, Pencil, CheckCircle2 } from 'lucide-react';
import { BranchId, Product, ProductCategory } from '../../types/database';
import {
  calculateWeightedAverageCost,
  formatQty,
  formatRupiah,
} from '../../domain/calculations';

export interface PurchaseStockPayload {
  productId: string;
  quantity: number;
  unitCostPrice: number;
  newSellingPrice?: number | null;
  supplierNote?: string;
}

export interface AdjustStockPayload {
  productId: string;
  newStock: number;
  reason: string;
}

interface StokPageProps {
  products: Product[];
  onPurchaseStock: (payload: PurchaseStockPayload) => Promise<{ error: string | null }>;
  onSaveProduct: (
    product: Omit<Product, 'id' | 'is_active'> & { id?: string },
  ) => Promise<{ error: string | null }>;
  onAdjustStock: (payload: AdjustStockPayload) => Promise<{ error: string | null }>;
}

const PRODUCT_CATEGORIES: { id: ProductCategory; label: string }[] = [
  { id: 'BBM_RESMI', label: 'BBM Resmi (Pertashop)' },
  { id: 'BBM_ECERAN', label: 'BBM Eceran (Toko)' },
  { id: 'LPG_GALON', label: 'Gas LPG / Air Galon' },
  { id: 'OLI', label: 'Oli & Pelumas' },
  { id: 'SPAREPART', label: 'Sparepart Kendaraan' },
  { id: 'ALAT_TANI', label: 'Alat Pertanian' },
  { id: 'LAINNYA', label: 'Barang Lainnya' },
];

export function StokPage({
  products,
  onPurchaseStock,
  onSaveProduct,
  onAdjustStock,
}: StokPageProps) {
  const [branchFilter, setBranchFilter] = useState<'ALL' | BranchId>('ALL');
  const [search, setSearch] = useState('');

  // Active modal states
  const [purchaseTarget, setPurchaseTarget] = useState<Product | null>(null);
  const [purchaseQty, setPurchaseQty] = useState('');
  const [purchaseUnitCost, setPurchaseUnitCost] = useState('');
  const [purchaseNewSell, setPurchaseNewSell] = useState('');
  const [purchaseNote, setPurchaseNote] = useState('');

  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustNewStock, setAdjustNewStock] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const [editingProduct, setEditingProduct] = useState<
    (Omit<Product, 'id' | 'is_active'> & { id?: string }) | null
  >(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const visibleProducts = products.filter((p) => {
    if (branchFilter !== 'ALL' && p.branch_id !== branchFilter) return false;
    if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const previewNewHpp =
    purchaseTarget && Number(purchaseQty) > 0 && purchaseUnitCost !== ''
      ? calculateWeightedAverageCost(
          purchaseTarget.stock,
          purchaseTarget.current_cost_price,
          Number(purchaseQty),
          Number(purchaseUnitCost),
        )
      : null;

  async function handlePurchaseSubmit(e: FormEvent) {
    e.preventDefault();
    if (!purchaseTarget || submitting) return;
    const qty = Number(purchaseQty);
    const cost = Number(purchaseUnitCost);
    if (qty <= 0 || cost < 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onPurchaseStock({
      productId: purchaseTarget.id,
      quantity: qty,
      unitCostPrice: cost,
      newSellingPrice: purchaseNewSell.trim() ? Number(purchaseNewSell) : null,
      supplierNote: purchaseNote.trim() || undefined,
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg(`Stok ${purchaseTarget.name} berhasil ditambahkan!`);
      setPurchaseTarget(null);
      setPurchaseQty('');
      setPurchaseUnitCost('');
      setPurchaseNewSell('');
      setPurchaseNote('');
    }
    setSubmitting(false);
  }

  async function handleAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    if (!adjustTarget || submitting || !adjustReason.trim()) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onAdjustStock({
      productId: adjustTarget.id,
      newStock: Number(adjustNewStock),
      reason: adjustReason.trim(),
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg(`Stok fisik ${adjustTarget.name} berhasil disesuaikan!`);
      setAdjustTarget(null);
      setAdjustNewStock('');
      setAdjustReason('');
    }
    setSubmitting(false);
  }

  async function handleProductSave(e: FormEvent) {
    e.preventDefault();
    if (!editingProduct || submitting || !editingProduct.name.trim()) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onSaveProduct(editingProduct);
    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg(`Data barang ${editingProduct.name} berhasil disimpan!`);
      setEditingProduct(null);
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Header Filter & Tambah Barang */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 1, label: 'Pertashop' },
                { id: 2, label: 'Toko' },
              ] as const
            ).map((tab) => (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setBranchFilter(tab.id)}
                className={`min-h-[44px] px-4 rounded-xl font-bold text-sm border-2 ${
                  branchFilter === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setEditingProduct({
                branch_id: 2,
                name: '',
                category: 'SPAREPART',
                unit: 'Pcs',
                is_decimal: false,
                stock: 0,
                current_cost_price: 0,
                selling_price: 0,
                min_stock_alert: 5,
              })
            }
            className="min-h-[46px] px-4 rounded-xl bg-slate-900 text-white font-bold flex items-center gap-1.5"
          >
            <Plus className="w-5 h-5" />
            <span>Barang Baru</span>
          </button>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama barang di stok..."
          className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-4 text-base"
        />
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

      {/* Form Kulakan Masuk */}
      {purchaseTarget && (
        <form
          onSubmit={handlePurchaseSubmit}
          className="rounded-2xl bg-blue-50 border-2 border-blue-700 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-slate-900">
              Kulakan Masuk: {purchaseTarget.name}
            </h3>
            <button
              type="button"
              onClick={() => setPurchaseTarget(null)}
              className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-300 font-bold"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="purchaseQty" className="block text-base font-bold text-slate-800 mb-1">
                Jumlah Masuk ({purchaseTarget.unit})
              </label>
              <input
                id="purchaseQty"
                type="number"
                step={purchaseTarget.is_decimal ? '0.01' : '1'}
                min={purchaseTarget.is_decimal ? '0.01' : '1'}
                required
                value={purchaseQty}
                onChange={(e) => setPurchaseQty(e.target.value)}
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="purchaseUnitCost"
                className="block text-base font-bold text-slate-800 mb-1"
              >
                Harga Beli Satuan Baru (Rp)
              </label>
              <input
                id="purchaseUnitCost"
                type="number"
                min="0"
                required
                value={purchaseUnitCost}
                onChange={(e) => setPurchaseUnitCost(e.target.value)}
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-bold"
              />
            </div>
          </div>

          {previewNewHpp !== null && (
            <div className="rounded-xl bg-white p-3 border border-blue-300 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700">Modal Rata-rata Baru (HPP):</span>
              <span className="text-lg font-extrabold text-blue-800">
                {formatRupiah(previewNewHpp)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="purchaseNewSell"
                className="block text-sm font-bold text-slate-700 mb-1"
              >
                Ubah Harga Jual (Opsional, saat ini {formatRupiah(purchaseTarget.selling_price)})
              </label>
              <input
                id="purchaseNewSell"
                type="number"
                min="0"
                value={purchaseNewSell}
                onChange={(e) => setPurchaseNewSell(e.target.value)}
                placeholder="Kosongkan jika tetap"
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-4 text-base"
              />
            </div>
            <div>
              <label htmlFor="purchaseNote" className="block text-sm font-bold text-slate-700 mb-1">
                Catatan Supplier / DO (Opsional)
              </label>
              <input
                id="purchaseNote"
                type="text"
                value={purchaseNote}
                onChange={(e) => setPurchaseNote(e.target.value)}
                placeholder="Misal: DO Pertamina / Sales Oli"
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-4 text-base"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !(Number(purchaseQty) > 0) || purchaseUnitCost === ''}
            className="w-full min-h-[54px] rounded-xl bg-blue-700 text-white text-lg font-extrabold disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Kulakan'}
          </button>
        </form>
      )}

      {/* Form Koreksi Stok Fisik */}
      {adjustTarget && (
        <form
          onSubmit={handleAdjustSubmit}
          className="rounded-2xl bg-amber-50 border-2 border-amber-600 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-slate-900">
              Koreksi Stok Fisik: {adjustTarget.name}
            </h3>
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-300 font-bold"
            >
              Tutup
            </button>
          </div>

          <p className="text-sm font-semibold text-slate-700">
            Stok di sistem saat ini: {formatQty(adjustTarget.stock, adjustTarget.is_decimal, adjustTarget.unit)}
          </p>

          <div>
            <label htmlFor="adjustNewStock" className="block text-base font-bold text-slate-800 mb-1">
              Stok Fisik Sebenarnya ({adjustTarget.unit})
            </label>
            <input
              id="adjustNewStock"
              type="number"
              step={adjustTarget.is_decimal ? '0.01' : '1'}
              required
              value={adjustNewStock}
              onChange={(e) => setAdjustNewStock(e.target.value)}
              className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-lg font-bold"
            />
          </div>

          <div>
            <label htmlFor="adjustReason" className="block text-base font-bold text-slate-800 mb-1">
              Alasan Koreksi
            </label>
            <input
              id="adjustReason"
              type="text"
              required
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="Misal: Penyusutan penguapan BBM / Cek fisik rak"
              className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-base"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !adjustReason.trim() || adjustNewStock === ''}
            className="w-full min-h-[54px] rounded-xl bg-amber-700 text-white text-lg font-extrabold disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Koreksi Stok'}
          </button>
        </form>
      )}

      {/* Form Tambah / Edit Barang */}
      {editingProduct && (
        <form
          onSubmit={handleProductSave}
          className="rounded-2xl bg-white border-2 border-slate-900 p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-slate-900">
              {editingProduct.id ? 'Ubah Data Barang' : 'Tambah Barang Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="min-h-[40px] px-3 rounded-lg bg-slate-100 font-bold"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prodBranch" className="block text-sm font-bold text-slate-800 mb-1">
                Unit Usaha
              </label>
              <select
                id="prodBranch"
                value={editingProduct.branch_id}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    branch_id: Number(e.target.value) as BranchId,
                  })
                }
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base font-semibold"
              >
                <option value={2}>Toko Umum & BBM Eceran</option>
                <option value={1}>Pertashop</option>
              </select>
            </div>

            <div>
              <label htmlFor="prodCat" className="block text-sm font-bold text-slate-800 mb-1">
                Kategori
              </label>
              <select
                id="prodCat"
                value={editingProduct.category}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    category: e.target.value,
                    is_decimal: e.target.value === 'BBM_RESMI' || e.target.value === 'BBM_ECERAN',
                    unit:
                      e.target.value === 'BBM_RESMI' || e.target.value === 'BBM_ECERAN'
                        ? 'Liter'
                        : editingProduct.unit,
                  })
                }
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base font-semibold"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prodName" className="block text-sm font-bold text-slate-800 mb-1">
                Nama Barang
              </label>
              <input
                id="prodName"
                type="text"
                required
                value={editingProduct.name}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base"
              />
            </div>

            <div>
              <label htmlFor="prodUnit" className="block text-sm font-bold text-slate-800 mb-1">
                Satuan (Liter / Tabung / Galon / Botol / Pcs)
              </label>
              <input
                id="prodUnit"
                type="text"
                required
                value={editingProduct.unit}
                onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="prodCost" className="block text-sm font-bold text-slate-800 mb-1">
                Modal / HPP (Rp)
              </label>
              <input
                id="prodCost"
                type="number"
                min="0"
                required
                value={editingProduct.current_cost_price}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    current_cost_price: Number(e.target.value) || 0,
                  })
                }
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base font-bold"
              />
            </div>

            <div>
              <label htmlFor="prodSell" className="block text-sm font-bold text-slate-800 mb-1">
                Harga Jual (Rp)
              </label>
              <input
                id="prodSell"
                type="number"
                min="0"
                required
                value={editingProduct.selling_price}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    selling_price: Number(e.target.value) || 0,
                  })
                }
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base font-bold"
              />
            </div>

            <div>
              <label htmlFor="prodAlert" className="block text-sm font-bold text-slate-800 mb-1">
                Batas Stok Menipis
              </label>
              <input
                id="prodAlert"
                type="number"
                min="0"
                value={editingProduct.min_stock_alert}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    min_stock_alert: Number(e.target.value) || 0,
                  })
                }
                className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 text-base"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] rounded-xl bg-slate-900 text-white text-lg font-extrabold"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Barang'}
          </button>
        </form>
      )}

      {/* Daftar Stok */}
      <div className="space-y-3">
        {visibleProducts.map((p) => {
          const isLow = p.stock <= p.min_stock_alert;
          return (
            <div
              key={p.id}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-extrabold mb-1 ${
                      p.branch_id === 1
                        ? 'bg-blue-100 text-blue-900'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {p.branch_id === 1 ? 'Pertashop' : 'Toko'}
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
                  <p className="text-sm font-semibold text-slate-600">
                    Modal: {formatRupiah(p.current_cost_price)} • Jual:{' '}
                    <span className="text-slate-900 font-bold">{formatRupiah(p.selling_price)}</span>
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xl font-extrabold text-slate-900">
                    {formatQty(p.stock, p.is_decimal, p.unit)}
                  </p>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-extrabold ${
                      isLow ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isLow ? 'Stok Menipis' : 'Stok Aman'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  aria-label={`Kulakan Masuk ${p.name}`}
                  onClick={() => {
                    setPurchaseTarget(p);
                    setAdjustTarget(null);
                    setEditingProduct(null);
                    window.scrollTo?.({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-blue-700 text-white font-bold text-sm flex items-center gap-1.5"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>+ Kulakan Masuk</span>
                </button>

                <button
                  type="button"
                  aria-label={`Koreksi Stok ${p.name}`}
                  onClick={() => {
                    setAdjustTarget(p);
                    setAdjustNewStock(String(p.stock));
                    setPurchaseTarget(null);
                    setEditingProduct(null);
                    window.scrollTo?.({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-amber-100 text-amber-950 font-bold text-sm flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Koreksi Stok Fisik</span>
                </button>

                <button
                  type="button"
                  aria-label={`Ubah Barang ${p.name}`}
                  onClick={() => {
                    setEditingProduct({ ...p });
                    setPurchaseTarget(null);
                    setAdjustTarget(null);
                    window.scrollTo?.({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm flex items-center gap-1"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
