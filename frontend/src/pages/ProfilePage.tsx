import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Edit2, Fish, Mail, MapPin, Phone, TrendingUp } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import type { ProfileStats } from '@/lib/types';
import { formatDate, formatKgPlain, initials, roleLabel, tripStatusLabel } from '@/lib/utils';

export function ProfilePage() {
  const user = useAuthStore(s => s.user)!;
  const { data: stats } = useQuery({
    queryKey: ['profile-stats'],
    queryFn: async () => (await api.get<ProfileStats>('/profile/stats')).data,
  });

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-start gap-6 flex-wrap">
          <div className="w-20 h-20 rounded-2xl bg-brand-700 text-white text-2xl font-bold flex items-center justify-center">
            {initials(user.fullName)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold">{user.fullName}</h1>
            <p className="text-ink-400 mt-0.5">{roleLabel(user.role)}{stats?.recentTrips[0] ? ` · ${stats.recentTrips[0].vessel}` : ''}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm mt-3 text-ink-500">
              <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" /> {user.email}</span>
              {user.phone && <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" /> {user.phone}</span>}
              {user.address && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {user.address}</span>}
            </div>
          </div>
          <Link to="/profile/edit" className="btn-outline">
            <Edit2 className="w-4 h-4" /> Редактировать профиль
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={<Anchor className="w-5 h-5 text-brand-700" />} bg="bg-brand-50" value={stats?.tripsCount ?? '—'} label="Совершено рейсов" />
        <StatCard icon={<Fish className="w-5 h-5 text-emerald-600" />} bg="bg-emerald-50" value={stats ? `${(stats.totalCatchKg / 1000).toFixed(1)} т` : '—'} label="Суммарный улов" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-amber-600" />} bg="bg-amber-50" value={stats ? `${(stats.avgCatchKg / 1000).toFixed(1)} т` : '—'} label="Средний улов/рейс" />
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-brand-700" /> Личная статистика</h2>
        <div className="grid lg:grid-cols-3 gap-6 items-center">
          <div className="space-y-2">
            <StatRow color="border-brand-700" label="Всего рейсов" value={stats?.tripsCount ?? 0} />
            <StatRow color="border-emerald-500" label="Суммарный улов" value={`${stats ? (stats.totalCatchKg / 1000).toFixed(1) : 0} т`} />
            <StatRow color="border-amber-500" label="Средний улов/рейс" value={`${stats ? (stats.avgCatchKg / 1000).toFixed(1) : 0} т`} />
            <StatRow color="border-violet-500" label="Активных банок" value={stats?.banksCount ?? 0} />
          </div>
          <div className="lg:col-span-2 h-72">
            {stats && (
              <>
                <div className="text-sm font-semibold mb-2 text-ink-700">Улов по месяцам (кг)</div>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.monthlyCatch.map(m => ({ ...m, label: formatMonth(m.month) }))}>
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false}
                      tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}т` : `${v}`} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                      formatter={(v: number) => [`${v.toLocaleString('ru-RU')} кг`, 'Улов']}
                    />
                    <Bar dataKey="kg" fill="#1f5d70" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4">Последние рейсы</h2>
        {!stats?.recentTrips.length && <div className="text-sm text-ink-400 py-4 text-center">У вас пока нет рейсов</div>}
        {!!stats?.recentTrips.length && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-400 text-xs uppercase">
                <tr>
                  <th className="text-left py-3 pr-4 font-medium">Рейс</th>
                  <th className="text-left py-3 pr-4 font-medium">Судно</th>
                  <th className="text-left py-3 pr-4 font-medium">Период</th>
                  <th className="text-left py-3 pr-4 font-medium">Банки</th>
                  <th className="text-left py-3 pr-4 font-medium">Улов, кг</th>
                  <th className="text-left py-3 pr-4 font-medium">Статус</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTrips.map(t => (
                  <tr key={t.id} className="border-t border-ink-100">
                    <td className="py-3 pr-4"><Link to={`/trips/${t.id}`} className="text-brand-700 font-semibold hover:underline">{t.code}</Link></td>
                    <td className="py-3 pr-4">{t.vessel}</td>
                    <td className="py-3 pr-4 text-ink-500">{formatDate(t.departureDate)}{t.returnDate ? ` — ${formatDate(t.returnDate)}` : ' — в процессе'}</td>
                    <td className="py-3 pr-4 font-medium">{t.banksCount}</td>
                    <td className="py-3 pr-4 font-semibold">{formatKgPlain(t.totalCatchKg)}</td>
                    <td className="py-3 pr-4"><span className={tripStatusLabel(t.status).cls}>{tripStatusLabel(t.status).label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, bg, value, label }: { icon: React.ReactNode; bg: string; value: any; label: string }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl ${bg} flex items-center justify-center`}>{icon}</div>
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm text-ink-400">{label}</div>
      </div>
    </div>
  );
}

function StatRow({ color, label, value }: { color: string; label: string; value: any }) {
  return (
    <div className={`border-l-4 ${color} bg-ink-50 px-4 py-2.5 rounded-r-md flex items-center justify-between`}>
      <span className="text-sm text-ink-500">{label}</span>
      <span className="font-bold">{value}</span>
    </div>
  );
}

function formatMonth(ym: string): string {
  const [, m] = ym.split('-');
  const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  return months[Number(m) - 1] || ym;
}
