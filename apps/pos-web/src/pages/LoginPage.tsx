import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import type { User } from '../types';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const { token, user } = res.data.data as { token: string; user: User };
      setAuth(token, user);

      // Role-based redirect
      if (user.role === 'dapur') navigate('/kitchen');
      else navigate('/kasir');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Login gagal. Periksa email dan password.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #050f1e 0%, #0f2540 50%, #1e3a5f 100%)' }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl items-center justify-center mb-4 shadow-lg" style={{ background: 'linear-gradient(135deg, #fbbf24, #f59e0b)' }}>
            <Coffee size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">KopiLuvium</h1>
          <p className="text-white/40 text-sm mt-1 tracking-widest uppercase font-medium">Point of Sale</p>
        </div>

        {/* Form card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-lg font-bold text-brand-500 mb-6">Masuk ke Sistem</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@projectkp.com"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent transition pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 rounded-xl font-bold text-white text-base transition-all active:scale-[0.98] disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #0f2540)' }}
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            Hubungi admin jika lupa password
          </p>
        </div>

        {/* Demo hint */}
        <div className="mt-4 bg-white/5 rounded-xl p-4 text-xs text-gray-400 space-y-1">
          <p className="font-medium text-gray-300 mb-2">Demo credentials (klik untuk isi otomatis):</p>
          {[
            { email: 'admin@projectkp.com', pw: 'admin123', role: 'Admin' },
            { email: 'kasir@projectkp.com', pw: 'kasir123', role: 'Kasir' },
            { email: 'dapur@projectkp.com', pw: 'dapur123', role: 'Dapur' },
          ].map((c) => (
            <button
              key={c.email}
              type="button"
              onClick={() => { setEmail(c.email); setPassword(c.pw); }}
              className="block w-full text-left px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <span className="text-white/80 font-semibold">{c.role}</span>
              {'  '}
              <span className="text-white/40">{c.email} / {c.pw}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
