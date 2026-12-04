import { ReactNode } from 'react';
import { Fuel, Store, Package, Wallet, BarChart3, LogOut } from 'lucide-react';

export type NavTab = 'pertashop' | 'toko' | 'stok' | 'kasbon' | 'laporan';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onSignOut: () => void;
  unpaidKasbonCount?: number;
  lowStockCount?: number;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Fuel; activeClass: string }[] = [
  {
    id: 'pertashop',
    label: 'Pertashop',
    icon: Fuel,
    activeClass: 'text-blue-700 bg-blue-50 border-t-4 border-blue-700',
  },
  {
    id: 'toko',
    label: 'Kasir Toko',
    icon: Store,
    activeClass: 'text-emerald-700 bg-emerald-50 border-t-4 border-emerald-700',
  },
  {
    id: 'stok',
    label: 'Stok',
    icon: Package,
    activeClass: 'text-slate-900 bg-slate-100 border-t-4 border-slate-800',
  },
  {
    id: 'kasbon',
    label: 'Kasbon & Biaya',
    icon: Wallet,
    activeClass: 'text-amber-800 bg-amber-50 border-t-4 border-amber-600',
  },
  {
    id: 'laporan',
    label: 'Laporan',
    icon: BarChart3,
    activeClass: 'text-indigo-700 bg-indigo-50 border-t-4 border-indigo-700',
  },
];

export function AppShell({
  activeTab,
  onTabChange,
  onSignOut,
  unpaidKasbonCount = 0,
  lowStockCount = 0,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Usaha Keluarga</h1>
          <p className="text-sm font-medium text-slate-600">
            {activeTab === 'pertashop' ? 'Unit Pertashop (BBM Resmi)' : 'Pertashop & Toko Umum'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold flex items-center gap-2 hover:bg-slate-100"
        >
          <LogOut className="w-5 h-5" />
          <span>Keluar</span>
        </button>
      </header>

      <main className="max-w-3xl mx-auto p-4">{children}</main>

      <nav
        aria-label="Menu Utama"
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-slate-200 grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badge =
            item.id === 'stok'
              ? lowStockCount
              : item.id === 'kasbon'
                ? unpaidKasbonCount
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative min-h-[64px] flex flex-col items-center justify-center gap-1 px-1 text-xs sm:text-sm font-bold transition-colors ${
                isActive ? item.activeClass : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-6 h-6 shrink-0" />
              <span className="leading-tight text-center">{item.label}</span>
              {badge > 0 && (
                <span className="absolute top-1.5 right-2 min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
