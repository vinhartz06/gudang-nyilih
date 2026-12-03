import { FormEvent, useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { apiRequest, setAuth } from '../api/client';
import type { AuthResponse, User } from '../types';
import { showError, showToast } from '../utils/alert';

interface AuthPageProps {
  onSuccess: (user: User) => void;
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const [nim, setNim] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { nim, full_name: fullName, email, phone, password };

      const data = await apiRequest<AuthResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setAuth(data.token, data.user);
      showToast(
        mode === 'login'
          ? `Selamat datang kembali, ${data.user.full_name}!`
          : `Akun berhasil dibuat. Selamat datang, ${data.user.full_name}!`
      );
      onSuccess(data.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memproses autentikasi.';
      await showError(mode === 'login' ? 'Gagal Masuk' : 'Gagal Daftar', message);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-border bg-surface text-ink placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine';

  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl p-6 sm:p-8">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pine-tint text-pine text-sm font-medium mb-3">
            Gudang Nyilih
          </div>
          <h1 className="text-[28px] font-semibold text-ink leading-tight">
            {mode === 'login' ? 'Masuk ke Akun' : 'Daftar Anggota Baru'}
          </h1>
          <p className="text-muted mt-1">Ambil, pakai, balikin — sistem peminjaman inventaris.</p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-subtle border border-border mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`min-h-[44px] rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              mode === 'login' ? 'bg-surface text-ink border border-border' : 'text-muted hover:text-ink'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`min-h-[44px] rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              mode === 'register' ? 'bg-surface text-ink border border-border' : 'text-muted hover:text-ink'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Daftar Member</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="nim" className="block text-sm font-medium text-ink mb-1.5">
                  NIM
                </label>
                <input
                  id="nim"
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="Contoh: 220002011"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-ink mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  id="full_name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-ink mb-1.5">
                  Nomor HP / WhatsApp
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className={inputClass}
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-ink mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@kampus.ac.id"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-ink mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-pine hover:bg-pine-hover text-white font-medium transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk ke Gudang Nyilih'
              : 'Daftar Sekarang'}
          </button>
        </form>
      </div>
    </main>
  );
}
