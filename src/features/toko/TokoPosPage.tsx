import { useState, FormEvent } from 'react';
import { Search, Plus, Minus, Trash2, AlertTriangle, CheckCircle2, Tag } from 'lucide-react';
import { PaymentMethod, Product, SaleCartItemInput } from '../../types/database';
import {
  formatQty,
  formatRupiah,
  litersToRupiah,
  round2,
  rupiahToLiters,
} from '../../domain/calculations';

export interface TokoCheckoutPayload {
  paymentMethod: PaymentMethod;
  customerName?: string;
  notes?: string;
  items: SaleCartItemInput[];
}

interface CartEntry {
  product: Product;
  quantity: number;
  sellingPrice: number;
  editingPrice: boolean;
}

interface TokoPosPageProps {
  products: Product[];
  onCheckout: (payload: TokoCheckoutPayload) => Promise<{ error: string | null }>;
}

const CATEGORIES = [
  { id: 'ALL', label: 'Semua' },
  { id: 'BBM_ECERAN', label: 'BBM Eceran' },
  { id: 'LPG_GALON', label: 'LPG / Galon' },
  { id: 'OLI', label: 'Oli' },
  { id: 'SPAREPART', label: 'Sparepart' },
  { id: 'ALAT_TANI', label: 'Alat Tani' },
];

export function TokoPosPage({ products, onCheckout }: TokoPosPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [cart, setCart] = useState<CartEntry[]>([]);

  // Decimal modal state
  const [decimalProduct, setDecimalProduct] = useState<Product | null>(null);
  const [decimalRp, setDecimalRp] = useState('');
  const [decimalLiters, setDecimalLiters] = useState('');

  // Checkout state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TUNAI');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const filteredProducts = products.filter((p) => {
    if (p.branch_id !== 2) return false;
    if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
    if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  function addOrMergeCart(product: Product, addQty: number) {
    setSuccessMsg(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id
            ? { ...c, quantity: round2(c.quantity + addQty) }
            : c,
        );
      }
      return [
        ...prev,
        {
          product,
          quantity: round2(addQty),
          sellingPrice: product.selling_price,
          editingPrice: false,
        },
      ];
    });
  }

  function handleConfirmDecimal() {
    if (!decimalProduct) return;
    const qty = Number(decimalLiters) || 0;
    if (qty <= 0) return;
    addOrMergeCart(decimalProduct, qty);
    setDecimalProduct(null);
    setDecimalRp('');
    setDecimalLiters('');
  }

  const totalBelanja = cart.reduce(
    (sum, item) => sum + Math.round(item.quantity * item.sellingPrice),
    0,
  );

  const hasStockShortage = cart.some((item) => item.product.stock < item.quantity);

  const canCheckout =
    cart.length > 0 &&
    !submitting &&
    (paymentMethod !== 'KASBON' || customerName.trim().length > 0);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (!canCheckout) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await onCheckout({
      paymentMethod,
      customerName: paymentMethod === 'KASBON' ? customerName.trim() : undefined,
      notes: notes.trim() || undefined,
      items: cart.map((c) => ({
        product_id: c.product.id,
        quantity: c.quantity,
        selling_price: c.sellingPrice,
      })),
    });

    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessMsg('Transaksi Toko berhasil disimpan!');
      setCart([]);
      setCustomerName('');
      setNotes('');
      setPaymentMethod('TUNAI');
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Pencarian & Kategori */}
      <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="relative">
          <Search className="w-6 h-6 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang (misal: Solar, LPG, Oli)..."
            className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 pl-12 pr-4 text-lg focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`min-h-[44px] px-4 rounded-xl font-bold text-sm whitespace-nowrap border-2 ${
                categoryFilter === cat.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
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

      {/* Kalkulator BBM Desimal */}
      {decimalProduct && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-700 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-extrabold text-emerald-950">{decimalProduct.name}</h3>
              <p className="text-sm font-semibold text-emerald-800">
                Harga: {formatRupiah(decimalProduct.selling_price)} / {decimalProduct.unit}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDecimalProduct(null)}
              className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-300 font-bold text-slate-700"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="decimalRp" className="block text-base font-bold text-slate-800 mb-1">
                Masukkan Nominal Rupiah
              </label>
              <input
                id="decimalRp"
                type="number"
                min="0"
                value={decimalRp}
                onChange={(e) => {
                  const val = e.target.value;
                  setDecimalRp(val);
                  setDecimalLiters(
                    val ? String(rupiahToLiters(Number(val), decimalProduct.selling_price)) : '',
                  );
                }}
                placeholder="Contoh: 25000"
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-xl font-bold"
              />
            </div>

            <div>
              <label htmlFor="decimalLiters" className="block text-base font-bold text-slate-800 mb-1">
                Atau Jumlah {decimalProduct.unit}
              </label>
              <input
                id="decimalLiters"
                type="number"
                step="0.01"
                min="0"
                value={decimalLiters}
                onChange={(e) => {
                  const val = e.target.value;
                  setDecimalLiters(val);
                  setDecimalRp(
                    val ? String(litersToRupiah(Number(val), decimalProduct.selling_price)) : '',
                  );
                }}
                placeholder="Contoh: 2.5"
                className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 bg-white px-4 text-xl font-bold"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={!(Number(decimalLiters) > 0)}
            onClick={handleConfirmDecimal}
            className="w-full min-h-[52px] rounded-xl bg-emerald-700 text-white text-lg font-extrabold disabled:opacity-50"
          >
            Masukkan Keranjang
          </button>
        </div>
      )}

      {/* Daftar Produk Toko */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filteredProducts.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-3"
          >
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
              <p className="text-base font-bold text-emerald-800">
                {formatRupiah(p.selling_price)} / {p.unit}
              </p>
              <p
                className={`text-sm font-semibold ${
                  p.stock <= p.min_stock_alert ? 'text-red-700' : 'text-slate-600'
                }`}
              >
                Stok: {formatQty(p.stock, p.is_decimal, p.unit)}
              </p>
            </div>

            {p.is_decimal ? (
              <button
                type="button"
                aria-label={`Pilih ${p.name}`}
                onClick={() => {
                  setDecimalProduct(p);
                  setDecimalRp('');
                  setDecimalLiters('');
                  window.scrollTo?.({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[50px] px-4 rounded-xl bg-emerald-700 text-white font-extrabold text-base hover:bg-emerald-800"
              >
                Pilih Liter/Rp
              </button>
            ) : (
              <button
                type="button"
                aria-label={`Tambah ${p.name}`}
                onClick={() => addOrMergeCart(p, 1)}
                className="min-h-[50px] px-4 rounded-xl bg-emerald-700 text-white font-extrabold text-base flex items-center gap-1 hover:bg-emerald-800"
              >
                <Plus className="w-5 h-5" />
                <span>Tambah</span>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Keranjang Belanja */}
      {cart.length > 0 && (
        <form
          onSubmit={handleCheckout}
          className="rounded-2xl bg-white p-5 border-2 border-emerald-700 shadow-md space-y-4"
        >
          <h3 className="text-xl font-extrabold text-slate-900">Keranjang Belanja ({cart.length} Barang)</h3>

          {hasStockShortage && (
            <div className="rounded-xl bg-amber-50 border-2 border-amber-500 p-3 text-amber-950 font-semibold flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" />
              <span>
                Stok tercatat habis atau kurang di sistem. Transaksi tetap bisa disimpan agar pembeli tidak menunggu.
              </span>
            </div>
          )}

          <div className="divide-y divide-slate-200">
            {cart.map((item) => (
              <div key={item.product.id} className="py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{item.product.name}</p>
                    <p className="text-sm font-semibold text-slate-600">
                      {formatQty(item.quantity, item.product.is_decimal, item.product.unit)} ×{' '}
                      {formatRupiah(item.sellingPrice)}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-slate-900">
                    {formatRupiah(Math.round(item.quantity * item.sellingPrice))}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.product.name}`}
                      onClick={() =>
                        setCart((prev) =>
                          prev
                            .map((c) =>
                              c.product.id === item.product.id
                                ? { ...c, quantity: round2(c.quantity - (c.product.is_decimal ? 0.5 : 1)) }
                                : c,
                            )
                            .filter((c) => c.quantity > 0),
                        )
                      }
                      className="min-h-[42px] min-w-[42px] rounded-xl border-2 border-slate-300 flex items-center justify-center font-bold"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <span className="font-bold text-base px-2">
                      {formatQty(item.quantity, item.product.is_decimal, item.product.unit)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah lagi ${item.product.name}`}
                      onClick={() => addOrMergeCart(item.product, item.product.is_decimal ? 0.5 : 1)}
                      className="min-h-[42px] min-w-[42px] rounded-xl border-2 border-slate-300 flex items-center justify-center font-bold"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Ubah Harga ${item.product.name}`}
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((c) =>
                            c.product.id === item.product.id
                              ? { ...c, editingPrice: !c.editingPrice }
                              : c,
                          ),
                        )
                      }
                      className="min-h-[42px] px-3 rounded-xl bg-slate-100 text-slate-800 font-semibold text-sm flex items-center gap-1"
                    >
                      <Tag className="w-4 h-4" />
                      <span>Ubah Harga</span>
                    </button>

                    <button
                      type="button"
                      aria-label={`Hapus ${item.product.name}`}
                      onClick={() =>
                        setCart((prev) => prev.filter((c) => c.product.id !== item.product.id))
                      }
                      className="min-h-[42px] px-3 rounded-xl bg-red-50 text-red-700"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {item.editingPrice && (
                  <div className="pt-1">
                    <label
                      htmlFor={`price-${item.product.id}`}
                      className="block text-sm font-bold text-slate-700 mb-1"
                    >
                      Harga Jual {item.product.name}
                    </label>
                    <input
                      id={`price-${item.product.id}`}
                      type="number"
                      min="0"
                      value={item.sellingPrice}
                      onChange={(e) =>
                        setCart((prev) =>
                          prev.map((c) =>
                            c.product.id === item.product.id
                              ? { ...c, sellingPrice: Number(e.target.value) || 0 }
                              : c,
                          ),
                        )
                      }
                      className="w-full sm:w-56 min-h-[46px] rounded-xl border-2 border-emerald-600 px-3 text-lg font-bold"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Metode Bayar */}
          <div className="space-y-2 pt-2">
            <p className="text-base font-bold text-slate-800">Metode Pembayaran</p>
            <div className="grid grid-cols-4 gap-2">
              {(['TUNAI', 'QRIS', 'TRANSFER', 'KASBON'] as PaymentMethod[]).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`min-h-[48px] rounded-xl font-extrabold text-sm border-2 ${
                    paymentMethod === pm
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'KASBON' && (
            <div>
              <label htmlFor="tokoCustomer" className="block text-base font-bold text-slate-800 mb-1">
                Nama Pelanggan Kasbon
              </label>
              <input
                id="tokoCustomer"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Wajib isi nama peminjam"
                className="w-full min-h-[50px] rounded-xl border-2 border-amber-500 px-4 text-lg"
              />
            </div>
          )}

          <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-center justify-between">
            <span className="text-base font-bold text-slate-300">Total Bayar:</span>
            <span className="text-2xl font-extrabold text-emerald-400">
              {formatRupiah(totalBelanja)}
            </span>
          </div>

          <button
            type="submit"
            disabled={!canCheckout}
            className="w-full min-h-[58px] rounded-2xl bg-emerald-700 text-white text-xl font-extrabold hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? 'Sedang Menyimpan...' : 'Simpan Transaksi'}
          </button>
        </form>
      )}
    </div>
  );
}
