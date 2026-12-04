import { useState, FormEvent } from 'react';
import { Eye, EyeOff, Fuel } from 'lucide-react';

interface LoginPageProps {
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
}

export function LoginPage({ onSignIn }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    const { error } = await onSignIn(email.trim(), password);
    if (error) setErrorMsg(error);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg border border-slate-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-blue-700 text-white">
            <Fuel className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Usaha Keluarga</h1>
            <p className="text-base text-slate-600">Pertashop & Toko Umum</p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 border-2 border-red-500 p-4 text-red-900 font-semibold"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-lg font-semibold text-slate-800 mb-2">
              Email Keluarga
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 text-lg focus:border-blue-700 focus:outline-none"
              placeholder="contoh@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-lg font-semibold text-slate-800 mb-2">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 px-4 pr-14 text-lg focus:border-blue-700 focus:outline-none"
                placeholder="Masukkan kata sandi"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-600"
              >
                {showPassword ? <EyeOff className="w-6 h-6" /> : <Eye className="w-6 h-6" />}
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600">
            Sesi login otomatis tersimpan di HP ini sehingga tidak perlu masuk berulang kali.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[56px] rounded-xl bg-blue-700 text-white text-xl font-bold hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting ? 'Sedang Masuk...' : 'Masuk Aplikasi'}
          </button>
        </form>
      </div>
    </div>
  );
}
