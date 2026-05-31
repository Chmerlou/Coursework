import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { TripSummary } from '@/lib/types';
import { formatDate, formatKgPlain, tripStatusLabel } from '@/lib/utils';
import { AdminHeader } from './shared';

export function AdminTripsPage() {
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-trips', { status, from, to }],
    queryFn: async () => (await api.get<{ data: TripSummary[] }>('/trips', {
      params: { status: status || undefined, from: from || undefined, to: to || undefined },
    })).data.data,
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Журнал рейсов" subtitle="Все рейсы с расширенной фильтрацией" />
      <div className="card p-4 grid sm:grid-cols-4 gap-3">
        <div>
          <label className="label text-xs">Статус</label>
          <select value={status} onChange={e => setStatus(e.target.value)} className="input">
            <option value="">Все</option>
            <option value="active">Активные</option>
            <option value="completed">Завершённые</option>
            <option value="cancelled">Отменённые</option>
          </select>
        </div>
        <div><label className="label text-xs">С даты</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} className="input" /></div>
        <div><label className="label text-xs">По дату</label><input type="date" value={to} onChange={e => setTo(e.target.value)} className="input" /></div>
        <button onClick={() => { setStatus(''); setFrom(''); setTo(''); }} className="btn-outline self-end">Сбросить</button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-400 text-xs uppercase">
            <tr><th className="text-left py-3 px-4">Рейс</th><th className="text-left py-3 px-4">Катер</th><th className="text-left py-3 px-4">Период</th><th className="text-left py-3 px-4">Банок</th><th className="text-left py-3 px-4">Улов</th><th className="text-left py-3 px-4">Статус</th></tr>
          </thead>
          <tbody>
            {data?.map(t => (
              <tr key={t.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="py-3 px-4"><Link to={`/trips/${t.id}`} className="text-brand-700 font-semibold hover:underline">{t.code}</Link></td>
                <td className="py-3 px-4">{t.vessel?.name}</td>
                <td className="py-3 px-4 text-ink-500">{formatDate(t.departureDate)} {t.returnDate ? `— ${formatDate(t.returnDate)}` : '— в процессе'}</td>
                <td className="py-3 px-4 font-medium">{t.banksCount}</td>
                <td className="py-3 px-4 font-semibold">{formatKgPlain(t.totalCatchKg)}</td>
                <td className="py-3 px-4"><span className={tripStatusLabel(t.status).cls}><span className="dot" />{tripStatusLabel(t.status).label}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
