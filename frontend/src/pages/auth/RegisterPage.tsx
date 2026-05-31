import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Anchor, Eye, EyeOff, User, UserPlus } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';
import { BrandPanel } from './LoginPage';

export function RegisterPage() {
  const setAuth = useAuthStore(s => s.setAuth);
  const existingUser = useAuthStore(s => s.user);
  const navigate = useNavigate();
  const [role, setRole] = useState<'crew' | 'captain'>('crew');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  if (existingUser) return <Navigate to="/" replace />;

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Пароли не совпадают');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone || null,
        password: form.password,
        role,
      });
      setAuth({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      toast.success('Аккаунт создан');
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
      <div className="flex items-center justify-center p-8 lg:p-16 bg-white overflow-y-auto">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold text-ink-900">Создать аккаунт</h1>
          <p className="text-ink-400 mt-2">Зарегистрируйтесь, чтобы начать работу</p>

          <div className="mt-8 p-1 bg-ink-50 rounded-xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setRole('crew')}
              className={cn(
                'py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors',
                role === 'crew' ? 'bg-white text-ink-900 shadow-card' : 'text-ink-400'
              )}
            >
              <User className="w-4 h-4" /> Член команды
            </button>
            <button
              type="button"
              onClick={() => setRole('captain')}
              className={cn(
                'py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors',
                role === 'captain' ? 'bg-white text-ink-900 shadow-card' : 'text-ink-400'
              )}
            >
              <Anchor className="w-4 h-4" /> Капитан
            </button>
          </div>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label">Полное имя</label>
              <input
                value={form.fullName}
                onChange={e => update('fullName', e.target.value)}
                className="input"
                placeholder="Иванов Иван Иванович"
                required
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => update('email', e.target.value)}
                className="input"
                placeholder="example@flotiliya.ru"
                required
              />
            </div>
            <div>
              <label className="label">Телефон</label>
              <input
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                className="input"
                placeholder="+7 (900) 000-00-00"
              />
            </div>
            <div>
              <label className="label">Пароль</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => update('password', e.target.value)}
                  className="input pr-12"
                  placeholder="Минимум 6 символов"
                  required
                  minLength={6}
                />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400">
                  {showPwd ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="label">Подтверждение пароля</label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={e => update('confirmPassword', e.target.value)}
                className="input"
                placeholder="Повторите пароль"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <UserPlus className="w-4 h-4" />
              {loading ? 'Создание…' : role === 'crew' ? 'Присоединиться как Член команды' : 'Присоединиться как Капитан'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-ink-400">
            Уже есть аккаунт? <Link to="/login" className="text-brand-600 font-medium hover:underline">Войти</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
