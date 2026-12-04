import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell, NavTab } from './AppShell';

describe('AppShell Navigation', () => {
  it('menampilkan 5 menu bawah, berpindah tab saat diklik, dan memanggil onSignOut saat tombol Keluar ditekan', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    const onSignOut = vi.fn();

    render(
      <AppShell activeTab="pertashop" onTabChange={onTabChange} onSignOut={onSignOut}>
        <div>Konten Aktif</div>
      </AppShell>,
    );

    expect(screen.getByText('Konten Aktif')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pertashop/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kasir Toko/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Stok/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kasbon & Biaya/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Laporan/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kasir Toko/i }));
    expect(onTabChange).toHaveBeenCalledWith('toko' satisfies NavTab);

    await user.click(screen.getByRole('button', { name: /Keluar/i }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
