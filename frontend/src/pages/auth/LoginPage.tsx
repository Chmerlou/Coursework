import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Anchor, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';

export function LoginPage() {
  const setAuth = useAuthStore(s => s.setAuth);
  const existingUser = useAuthStore(s => s.user);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  if (existingUser) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      toast.success('Добро пожаловать!');
      navigate('/');
    } catch (e) {
      toast.error(extractError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <BrandPanel />
      <div className="flex items-center justify-center p-8 lg:p-16 bg-white">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold text-ink-900">Вход в систему</h1>
          <p className="text-ink-400 mt-2">Введите учётные данные для доступа</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div>
              <label className="label">Логин (email)</label>
              <input
                type="text"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input"
                placeholder="example@flotiliya.ru"
                required
              />
            </div>
            <div>
              <label className="label">Пароль</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input pr-12"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400"
                >
                  {showPwd ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <ArrowRight className="w-4 h-4" />
              {loading ? 'Вход…' : 'Войти'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-ink-400">
            Нет аккаунта? <Link to="/register" className="text-brand-600 font-medium hover:underline">Зарегистрироваться</Link>
          </div>

          <div className="mt-8 p-4 bg-ink-50 rounded-xl text-xs text-ink-500 space-y-1">
            <div className="font-semibold text-ink-700 mb-1">Тестовые учётные записи:</div>
            <div>Администратор: <code>admin@flotiliya.ru</code> / <code>password123</code></div>
            <div>Капитан: <code>captain@flotiliya.ru</code> / <code>password123</code></div>
            <div>Член команды: <code>crew@flotiliya.ru</code> / <code>password123</code></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BrandPanel() {
  return (
    <div className="relative hidden lg:flex flex-col justify-center px-16 text-white overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #2A7B92 0%, #1B4D5E 50%, #143542 100%)',
      }}
    >
      <div className="absolute inset-0 opacity-20" aria-hidden>
        <div className="absolute top-10 left-10 w-72 h-72 border-2 border-white/20 rounded-full" />
        <div className="absolute top-20 left-20 w-56 h-56 border-2 border-white/30 rounded-full" />
        <div className="absolute -bottom-32 -right-20 w-96 h-96 border-2 border-white/20 rounded-full" />
        <div className="absolute bottom-40 left-32 w-32 h-32 border-2 border-white/20 rounded-full" />
      </div>
      <div className="relative z-10 max-w-md mx-auto">
        <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mb-8">
          <Anchor className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-4xl font-bold">FishFleet</h2>
        <p className="text-white/80 mt-3 text-lg">Система управления рыболовной флотилией</p>
        <ul className="mt-10 space-y-3 text-white/90">
          {[
            'Мониторинг флота в реальном времени',
            'Управление рейсами и экипажами',
            'Аналитика и отчётность',
            'Учёт уловов по банкам и сортам',
          ].map(item => (
            <li key={item} className="flex items-center gap-3">
              <Check className="w-5 h-5 text-emerald-300" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
