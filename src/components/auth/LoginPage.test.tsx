import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  it('mengirim email & kata sandi saat tombol Masuk ditekan', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn().mockResolvedValue({ error: null });

    render(<LoginPage onSignIn={onSignIn} />);

    await user.type(screen.getByLabelText(/Email Keluarga/i), 'ortu@toko.id');
    await user.type(screen.getByLabelText(/Kata Sandi/i), 'rahasia123');
    await user.click(screen.getByRole('button', { name: /Masuk Aplikasi/i }));

    expect(onSignIn).toHaveBeenCalledWith('ortu@toko.id', 'rahasia123');
  });

  it('menampilkan pesan error jelas jika email atau kata sandi salah serta bisa menampilkan sandi', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn().mockResolvedValue({ error: 'Email atau kata sandi salah.' });

    render(<LoginPage onSignIn={onSignIn} />);

    const passwordInput = screen.getByLabelText(/Kata Sandi/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');
    await user.click(screen.getByRole('button', { name: /Lihat sandi/i }));
    expect(passwordInput.type).toBe('text');

    await user.type(screen.getByLabelText(/Email Keluarga/i), 'ortu@toko.id');
    await user.type(passwordInput, 'salah');
    await user.click(screen.getByRole('button', { name: /Masuk Aplikasi/i }));

    expect(await screen.findByText(/Email atau kata sandi salah/i)).toBeInTheDocument();
  });
});
