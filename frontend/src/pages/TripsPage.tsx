import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Filter, Anchor } from 'lucide-react';
import { api } from '@/lib/api';
import type { TripSummary } from '@/lib/types';
import { useAuthStore } from '@/stores/auth';
import { formatDate, formatKgPlain, tripStatusLabel } from '@/lib/utils';

export function TripsPage() {
  const user = useAuthStore(s => s.user)!;
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mine, setMine] = useState(user.role === 'crew');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['trips', { status, from, to, mine }],
    queryFn: async () => (await api.get<{ data: TripSummary[] }>('/trips', {
      params: {
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
        mine: mine ? true : undefined,
      },
    })).data.data,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Рейсы</h1>
          <p className="text-ink-400 mt-1">Журнал промысловой деятельности</p>
        </div>
        {(user.role === 'captain' || user.role === 'admin') && (
          <Link to="/trips/new" className="btn-primary">
            <Plus className="w-4 h-4" /> Создать рейс
          </Link>
        )}
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-700 mb-3">
          <Filter className="w-4 h-4" /> Фильтры
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="label text-xs">Статус</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className="input">
              <option value="">Все</option>
              <option value="active">Активные</option>
              <option value="completed">Завершённые</option>
            </select>
          </div>
          <div>
            <label className="label text-xs">С даты</label>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label text-xs">По дату</label>
            <input type="date" value={to} onChange={e => setTo(e.target.value)} className="input" />
          </div>
          <label className="flex items-center gap-2 text-sm self-end pb-2.5">
            <input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} className="rounded text-brand-700" />
            Только мои
          </label>
          <button onClick={() => { setStatus(''); setFrom(''); setTo(''); setMine(false); refetch(); }} className="btn-outline self-end">Сбросить</button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading && <div className="h-64 animate-pulse bg-ink-50" />}
        {data?.length === 0 && (
          <div className="text-center py-20">
            <Anchor className="w-12 h-12 text-ink-300 mx-auto mb-3" />
            <div className="text-ink-400">Рейсы не найдены</div>
          </div>
        )}
        {data && data.length > 0 && (
          <table className="w-full text-sm">
            <thead className="bg-ink-50">
              <tr className="text-ink-400">
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Рейс</th>
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Катер</th>
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Период</th>
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Банок</th>
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Улов</th>
                <th className="text-left font-medium py-3 px-4 uppercase text-xs tracking-wide">Статус</th>
              </tr>
            </thead>
            <tbody>
              {data.map(t => (
                <tr key={t.id} className="border-t border-ink-100 hover:bg-ink-50">
                  <td className="py-3 px-4">
                    <Link to={`/trips/${t.id}`} className="text-brand-700 font-semibold hover:underline">{t.code}</Link>
                  </td>
                  <td className="py-3 px-4">{t.vessel?.name}</td>
                  <td className="py-3 px-4 text-ink-500">
                    {formatDate(t.departureDate)} {t.returnDate ? `— ${formatDate(t.returnDate)}` : '— в процессе'}
                  </td>
                  <td className="py-3 px-4 font-medium">{t.banksCount}</td>
                  <td className="py-3 px-4 font-semibold">{formatKgPlain(t.totalCatchKg)}</td>
                  <td className="py-3 px-4">
                    <span className={tripStatusLabel(t.status).cls}><span className="dot" />{tripStatusLabel(t.status).label}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
