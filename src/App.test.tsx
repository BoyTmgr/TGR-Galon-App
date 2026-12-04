import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { supabase } from './lib/supabase';
import * as businessService from './services/businessService';

describe('Full App Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menampilkan LoginPage saat belum ada sesi login', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: null },
      error: null,
    } as never);
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockReturnValue({
      data: { subscription: { id: 'sub-1', callback: vi.fn(), unsubscribe: vi.fn() } },
    } as never);

    render(<App />);

    expect(await screen.findByRole('button', { name: /Masuk Aplikasi/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Keluarga/i)).toBeInTheDocument();
  });

  it('menampilkan AppShell dan memungkinkan berpindah antar 5 modul utama saat sudah login', async () => {
    const user = userEvent.setup();
    const fakeSession = {
      access_token: 'tok',
      refresh_token: 'ref',
      expires_in: 3600,
      token_type: 'bearer',
      user: { id: 'u-1', email: 'ortu@usaha.id' },
    };

    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: fakeSession },
      error: null,
    } as never);
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockReturnValue({
      data: { subscription: { id: 'sub-1', callback: vi.fn(), unsubscribe: vi.fn() } },
    } as never);

    vi.spyOn(businessService, 'fetchAllAppData').mockResolvedValue({
      products: [
        {
          id: 'prod-1',
          branch_id: 1,
          name: 'Pertamax',
          category: 'BBM_RESMI',
          unit: 'Liter',
          is_decimal: true,
          stock: 1400,
          current_cost_price: 11800,
          selling_price: 12500,
          min_stock_alert: 300,
          is_active: true,
        },
        {
          id: 'prod-2',
          branch_id: 2,
          name: 'Gas LPG 3kg (Isi)',
          category: 'LPG_GALON',
          unit: 'Tabung',
          is_decimal: false,
          stock: 3,
          current_cost_price: 18000,
          selling_price: 22000,
          min_stock_alert: 5,
          is_active: true,
        },
      ],
      lastMeterEnd: 2500,
      transactions: [],
      expenses: [],
    });

    render(<App />);

    // Default tab Pertashop tampil dengan meteran awal 2500
    expect(await screen.findByLabelText(/Meteran Awal/i)).toHaveValue(2500);

    // Pindah ke Kasir Toko
    await user.click(screen.getByRole('button', { name: /Kasir Toko/i }));
    expect(screen.getByText('Gas LPG 3kg (Isi)')).toBeInTheDocument();

    // Pindah ke Stok
    await user.click(screen.getByRole('button', { name: /^Stok/i }));
    expect(screen.getByText(/Stok Menipis/i)).toBeInTheDocument();

    // Pindah ke Kasbon & Biaya
    await user.click(screen.getByRole('button', { name: /Kasbon & Biaya/i }));
    expect(screen.getByText(/Total Kasbon Belum Dibayar/i)).toBeInTheDocument();

    // Pindah ke Laporan
    await user.click(screen.getByRole('button', { name: /^Laporan$/i }));
    expect(screen.getByText(/Unduh Laporan Excel/i)).toBeInTheDocument();
  });

  it('tidak menampilkan peringatan palsu Produk belum tersedia saat pemuatan awal gagal (misal error 42501)', async () => {
    const fakeSession = {
      access_token: 'tok',
      refresh_token: 'ref',
      expires_in: 3600,
      token_type: 'bearer',
      user: { id: 'u-1', email: 'ortu@usaha.id' },
    };

    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: fakeSession },
      error: null,
    } as never);
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockReturnValue({
      data: { subscription: { id: 'sub-1', callback: vi.fn(), unsubscribe: vi.fn() } },
    } as never);

    vi.spyOn(businessService, 'fetchAllAppData').mockRejectedValue({
      code: '42501',
      message: 'permission denied for table products',
    });

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /003_grant_authenticated_permissions\.sql/i,
    );
    expect(screen.queryByText(/Produk BBM Pertashop belum tersedia/i)).not.toBeInTheDocument();
  });
});
