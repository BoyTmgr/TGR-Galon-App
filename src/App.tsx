import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginPage } from './components/auth/LoginPage';
import { AppShell, NavTab } from './components/layout/AppShell';
import { PertashopPage } from './features/pertashop/PertashopPage';
import { TokoPosPage } from './features/toko/TokoPosPage';
import { StokPage } from './features/stok/StokPage';
import { KasbonBiayaPage } from './features/kasbon-biaya/KasbonBiayaPage';
import { LaporanPage } from './features/laporan/LaporanPage';
import { OperationalExpense, Product } from './types/database';
import { ReportTransaction } from './domain/reports';
import * as businessService from './services/businessService';

function MainApplication() {
  const { session, loading: authLoading, signIn, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('pertashop');

  const [products, setProducts] = useState<Product[]>([]);
  const [lastMeterEnd, setLastMeterEnd] = useState(0);
  const [transactions, setTransactions] = useState<ReportTransaction[]>([]);
  const [expenses, setExpenses] = useState<OperationalExpense[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setDataLoading(true);
    setLoadError(null);
    try {
      const data = await businessService.fetchAllAppData();
      setProducts(data.products);
      setLastMeterEnd(data.lastMeterEnd);
      setTransactions(data.transactions);
      setExpenses(data.expenses);
    } catch (err) {
      setLoadError(businessService.translateServiceError(err));
    } finally {
      setDataLoading(false);
      setInitialLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (session) {
      loadData();
    }
  }, [session, loadData]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <p className="text-lg font-bold text-slate-700">Memuat aplikasi...</p>
      </div>
    );
  }

  if (!session) {
    return <LoginPage onSignIn={signIn} />;
  }

  const pertamaxProduct = products.find((p) => p.branch_id === 1);
  const lowStockCount = products.filter((p) => p.stock <= p.min_stock_alert).length;
  const unpaidKasbon = transactions.filter((t) => t.payment_status === 'BELUM_LUNAS');

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onSignOut={signOut}
      lowStockCount={lowStockCount}
      unpaidKasbonCount={unpaidKasbon.length}
    >
      {loadError && (
        <div
          role="alert"
          className="mb-4 rounded-2xl bg-red-50 border-2 border-red-500 p-4 flex items-center justify-between gap-3"
        >
          <span className="text-red-900 font-semibold">{loadError}</span>
          <button
            type="button"
            onClick={loadData}
            className="min-h-[42px] px-3 rounded-xl bg-red-700 text-white font-bold flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Muat Ulang</span>
          </button>
        </div>
      )}

      {(!initialLoaded || dataLoading) && products.length === 0 && !loadError ? (
        <div className="rounded-2xl bg-white p-6 text-center border border-slate-200 font-bold text-slate-700">
          Mengambil data usaha terbaru...
        </div>
      ) : loadError && products.length === 0 ? null : (
        <>
          {activeTab === 'pertashop' && (
            <PertashopPage
              product={pertamaxProduct}
              lastMeterEnd={lastMeterEnd}
              onSubmitShift={async (payload) => {
                const res = await businessService.submitPertashopShiftRpc(payload);
                if (!res.error) await loadData();
                return res;
              }}
              onSubmitQuickSale={async (payload) => {
                const res = await businessService.submitSaleRpc({
                  branchId: 1,
                  paymentMethod: payload.paymentMethod,
                  customerName: payload.customerName,
                  notes: payload.notes,
                  items: [{ product_id: payload.productId, quantity: payload.quantity }],
                });
                if (!res.error) await loadData();
                return res;
              }}
            />
          )}

          {activeTab === 'toko' && (
            <TokoPosPage
              products={products}
              onCheckout={async (payload) => {
                const res = await businessService.submitSaleRpc({
                  branchId: 2,
                  paymentMethod: payload.paymentMethod,
                  customerName: payload.customerName,
                  notes: payload.notes,
                  items: payload.items,
                });
                if (!res.error) await loadData();
                return res;
              }}
            />
          )}

          {activeTab === 'stok' && (
            <StokPage
              products={products}
              onPurchaseStock={async (payload) => {
                const res = await businessService.submitStockPurchaseRpc(payload);
                if (!res.error) await loadData();
                return res;
              }}
              onSaveProduct={async (prod) => {
                const res = await businessService.saveProductItem(prod);
                if (!res.error) await loadData();
                return res;
              }}
              onAdjustStock={async (payload) => {
                const res = await businessService.adjustStockRpc(payload);
                if (!res.error) await loadData();
                return res;
              }}
            />
          )}

          {activeTab === 'kasbon' && (
            <KasbonBiayaPage
              unpaidKasbon={unpaidKasbon}
              expenses={expenses}
              onSettleKasbon={async (txId) => {
                const res = await businessService.settleKasbonRpc(txId);
                if (!res.error) await loadData();
                return res;
              }}
              onAddExpense={async (payload) => {
                const res = await businessService.addOperationalExpense(payload);
                if (!res.error) await loadData();
                return res;
              }}
            />
          )}

          {activeTab === 'laporan' && (
            <LaporanPage
              transactions={transactions}
              expenses={expenses}
              onVoidTransaction={async (txId) => {
                const res = await businessService.voidTransactionRpc(txId);
                if (!res.error) await loadData();
                return res;
              }}
            />
          )}
        </>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApplication />
    </AuthProvider>
  );
}
