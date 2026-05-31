import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { Vessel } from '@/lib/types';
import { vesselStatusLabel } from '@/lib/utils';

export function VesselsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['vessels', { search, status, type }],
    queryFn: async () => (await api.get<{ data: Vessel[] }>('/vessels', {
      params: { search: search || undefined, status: status || undefined, type: type || undefined },
    })).data.data,
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm text-brand-700 flex items-center gap-2 mb-2">
          <Link to="/" className="hover:underline">Главная</Link>
          <span>/</span>
          <span className="text-ink-400">Флотилия</span>
        </div>
        <h1 className="text-3xl font-bold">Флотилия</h1>
        <p className="text-ink-400 mt-1">Все катера фирмы и их текущий статус</p>
      </div>

      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по названию или типу…"
            className="input pl-10"
          />
        </div>
        <select value={type} onChange={e => setType(e.target.value)} className="input max-w-[200px]">
          <option value="">Все типы</option>
          <option value="Траулер">Траулер</option>
          <option value="Сейнер">Сейнер</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input max-w-[200px]">
          <option value="">Любой статус</option>
          <option value="in_port">В порту</option>
          <option value="at_sea">В море</option>
          <option value="maintenance">На обслуживании</option>
        </select>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading && Array(6).fill(0).map((_, i) => <div key={i} className="card h-56 animate-pulse" />)}
        {data?.length === 0 && (
          <div className="col-span-3 text-center py-16 text-ink-400">
            <Anchor className="w-12 h-12 mx-auto mb-3 text-ink-300" />
            Катера не найдены
          </div>
        )}
        {data?.map(v => (
          <Link to={`/vessels/${v.id}`} key={v.id} className="card p-5 block hover:border-brand-200 transition-colors group">
            <div className="flex items-start justify-between mb-6">
              <div className="w-12 h-12 rounded-lg bg-brand-50 flex items-center justify-center">
                <Anchor className="w-6 h-6 text-brand-700" />
              </div>
              <span className={vesselStatusLabel(v.status).cls}>
                <span className="dot" />
                {vesselStatusLabel(v.status).label}
              </span>
            </div>
            <div className="font-semibold text-base group-hover:text-brand-700">{v.name}</div>
            <div className="text-xs text-ink-400 mt-0.5">{v.type} · {v.displacementTons} т · {v.builtYear} г.</div>
            <div className="mt-4 pt-3 border-t border-ink-100 grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-ink-400">Порт</div>
                <div className="font-medium">{v.homePort || '—'}</div>
              </div>
              <div>
                <div className="text-ink-400">Рейсов</div>
                <div className="font-medium">{v.tripsCount ?? 0}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
