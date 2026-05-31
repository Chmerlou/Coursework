import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Anchor, BarChart3, BookOpen, Fish, MapPin, ShieldCheck, Users, Waves } from 'lucide-react';
import { api } from '@/lib/api';

export function AdminPage() {
  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data,
  });

  const sections = [
    { title: 'Катера', desc: 'Управление флотилией', icon: <Anchor className="w-5 h-5" />, to: '/admin/vessels', count: data?.vesselCount },
    { title: 'Банки', desc: 'Справочник промысловых районов', icon: <MapPin className="w-5 h-5" />, to: '/admin/banks', count: data?.bankCount },
    { title: 'Сорта рыбы', desc: 'Справочник сортов', icon: <Fish className="w-5 h-5" />, to: '/admin/species', count: data?.speciesCount },
    { title: 'Члены команды', desc: 'Справочник экипажа', icon: <Users className="w-5 h-5" />, to: '/admin/crew' },
    { title: 'Пользователи', desc: 'Блокировки и роли', icon: <ShieldCheck className="w-5 h-5" />, to: '/admin/users' },
    { title: 'Журнал рейсов', desc: 'Все рейсы с фильтрацией', icon: <BookOpen className="w-5 h-5" />, to: '/admin/trips', count: data?.tripCount },
    { title: 'Аналитические отчёты', desc: '11 отчётов из ТЗ', icon: <BarChart3 className="w-5 h-5" />, to: '/admin/reports' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Админ-панель</h1>
        <p className="text-ink-400 mt-1">Управление справочниками, рейсами и аналитикой</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={<Anchor className="w-5 h-5 text-brand-700" />} bg="bg-brand-50" value={data?.vesselCount ?? '—'} label="Катеров" />
        <Stat icon={<Waves className="w-5 h-5 text-emerald-600" />} bg="bg-emerald-50" value={data?.activeTrips ?? '—'} label="Активных рейсов" />
        <Stat icon={<BookOpen className="w-5 h-5 text-amber-600" />} bg="bg-amber-50" value={data?.tripCount ?? '—'} label="Всего рейсов" />
        <Stat icon={<Fish className="w-5 h-5 text-violet-600" />} bg="bg-violet-50" value={data ? `${(data.totalCatchKg / 1000).toFixed(1)} т` : '—'} label="Суммарный улов" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sections.map(s => (
          <Link to={s.to} key={s.to} className="card p-5 hover:border-brand-200 transition-colors block group">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center">{s.icon}</div>
              {s.count !== undefined && <span className="text-2xl font-bold text-ink-400">{s.count}</span>}
            </div>
            <div className="font-semibold group-hover:text-brand-700">{s.title}</div>
            <div className="text-sm text-ink-400 mt-1">{s.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, bg, value, label }: { icon: React.ReactNode; bg: string; value: any; label: string }) {
  return (
    <div className="card p-5">
      <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-3`}>{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-ink-400">{label}</div>
    </div>
  );
}
