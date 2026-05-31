import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { Anchor, ChevronDown, LogOut, ShieldCheck, User } from 'lucide-react';
import { useAuthStore } from '@/stores/auth';
import { cn, initials, roleLabel } from '@/lib/utils';
import { api } from '@/lib/api';

export function AppLayout() {
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!user) return null;

  const onLogout = async () => {
    const refreshToken = useAuthStore.getState().refreshToken;
    try { await api.post('/auth/logout', { refreshToken }); } catch {}
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Флотилия', end: true },
    { to: '/trips', label: 'Рейсы' },
    { to: '/banks', label: 'Банки' },
    { to: '/profile', label: 'Профиль' },
  ];
  if (user.role === 'admin') navItems.push({ to: '/admin', label: 'Админ-панель' });

  return (
    <div className="min-h-screen flex flex-col bg-ink-50">
      <header className="bg-white border-b border-ink-100 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <NavLink to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-brand-700 flex items-center justify-center">
                <Anchor className="w-5 h-5 text-white" />
              </div>
              <div className="font-bold text-ink-900 text-brand-700">FishFleet</div>
            </NavLink>
            <nav className="flex items-center gap-1">
              {navItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:text-ink-900'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen(v => !v)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-ink-100 rounded-full transition-colors"
              >
                <div className="w-8 h-8 rounded-md bg-brand-700 text-white text-xs font-semibold flex items-center justify-center">
                  {initials(user.fullName)}
                </div>
                <span className="text-sm font-medium hidden sm:block">
                  {abbreviateName(user.fullName)}
                </span>
                <ChevronDown className="w-4 h-4 text-ink-400" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white border border-ink-100 rounded-xl shadow-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-ink-100">
                    <div className="font-semibold text-sm">{user.fullName}</div>
                    <div className="text-xs text-ink-400 mt-0.5 flex items-center gap-1">
                      {user.role === 'admin' && <ShieldCheck className="w-3 h-3" />}
                      {roleLabel(user.role)}
                    </div>
                  </div>
                  <button
                    onClick={() => { setMenuOpen(false); navigate('/profile'); }}
                    className="w-full text-left px-4 py-2.5 hover:bg-ink-50 text-sm flex items-center gap-2"
                  >
                    <User className="w-4 h-4 text-ink-400" /> Мой профиль
                  </button>
                  {user.role === 'admin' && (
                    <button
                      onClick={() => { setMenuOpen(false); navigate('/admin'); }}
                      className="w-full text-left px-4 py-2.5 hover:bg-ink-50 text-sm flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 text-ink-400" /> Админ-панель
                    </button>
                  )}
                  <button
                    onClick={onLogout}
                    className="w-full text-left px-4 py-2.5 hover:bg-ink-50 text-sm flex items-center gap-2 text-rose-600 border-t border-ink-100"
                  >
                    <LogOut className="w-4 h-4" /> Выйти
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

function abbreviateName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[0];
  const init = parts.slice(1).map(p => p[0] + '.').join('');
  return `${last} ${init}`;
}
