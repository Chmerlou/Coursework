import { useState, useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { MapPin, Navigation } from 'lucide-react';
import { api } from '@/lib/api';
import type { FishingBank, TripSummary, Trip } from '@/lib/types';
import { formatDate, qualityLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';

export function BanksPage() {
  const user = useAuthStore(s => s.user)!;
  const isCrew = user.role === 'crew';

  const [selectedTripId, setSelectedTripId] = useState<number | 'all'>('all');
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);

  const banksQ = useQuery({
    queryKey: ['banks'],
    queryFn: async () => (await api.get<{ data: FishingBank[] }>('/banks')).data.data,
  });

  // For crew member — only their own trips. For captain/admin — all trips.
  const tripsQ = useQuery({
    queryKey: ['trips', { mine: isCrew }],
    queryFn: async () => (await api.get<{ data: TripSummary[] }>('/trips', {
      params: isCrew ? { mine: true } : undefined,
    })).data.data,
  });

  // Trip selected explicitly
  const selectedTripQ = useQuery({
    queryKey: ['trip', selectedTripId],
    queryFn: async () => (await api.get<Trip>(`/trips/${selectedTripId}`)).data,
    enabled: selectedTripId !== 'all',
  });

  // When "all" + crew: aggregate visited banks across all the crew's trips
  const crewTripsDetails = useQueries({
    queries: (isCrew && selectedTripId === 'all' && tripsQ.data ? tripsQ.data : []).map(t => ({
      queryKey: ['trip', t.id],
      queryFn: async () => (await api.get<Trip>(`/trips/${t.id}`)).data,
      staleTime: 60_000,
    })),
  });

  // Set of bank ids that should be highlighted as "visited"
  const visitedBankIds = useMemo(() => {
    if (selectedTripId !== 'all') {
      return new Set(selectedTripQ.data?.bankVisits.map(v => v.bankId) ?? []);
    }
    if (isCrew) {
      const ids = new Set<number>();
      for (const q of crewTripsDetails) {
        if (q.data) for (const v of q.data.bankVisits) ids.add(v.bankId);
      }
      return ids;
    }
    return new Set<number>();
  }, [selectedTripId, selectedTripQ.data, crewTripsDetails, isCrew]);

  // Visit details (when single trip selected) — by bank id
  const selectedBank = banksQ.data?.find(b => b.id === selectedBankId);
  const selectedBankVisit = selectedTripQ.data?.bankVisits.find(v => v.bankId === selectedBankId);

  // For crew member we filter the bank list to "their" banks only.
  // For captain/admin we keep showing the full reference list.
  const banksToShow = isCrew
    ? (banksQ.data?.filter(b => visitedBankIds.has(b.id)) ?? [])
    : (banksQ.data ?? []);

  // Map bounds — Barents sea region approximately
  const latMin = 68, latMax = 78, lonMin = 15, lonMax = 45;
  function project(b: FishingBank) {
    const lat = b.latitude ?? 72;
    const lon = b.longitude ?? 30;
    const x = ((lon - lonMin) / (lonMax - lonMin)) * 100;
    const y = (1 - (lat - latMin) / (latMax - latMin)) * 100;
    return { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) };
  }

  // For the route line — banks of the currently selected single trip
  const routeBanks = useMemo(() => {
    if (selectedTripId === 'all' || !selectedTripQ.data) return [];
    return selectedTripQ.data.bankVisits
      .map(v => banksQ.data?.find(b => b.id === v.bankId))
      .filter((b): b is FishingBank => !!b);
  }, [selectedTripId, selectedTripQ.data, banksQ.data]);

  const noTrips = isCrew && (tripsQ.data?.length ?? 0) === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">Карта рыболовных банок</h1>
          <p className="text-ink-400 mt-1">
            {isCrew
              ? 'Банки, которые вы посетили в составе экипажа'
              : 'Баренцево море · Норвежское море · Белое море'}
          </p>
        </div>
        <div>
          <label className="text-xs text-ink-400">Рейс</label>
          <select
            value={selectedTripId}
            onChange={e => setSelectedTripId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="input mt-1 min-w-[260px]"
            disabled={noTrips}
          >
            <option value="all">{isCrew ? 'Все мои рейсы' : 'Все банки фирмы'}</option>
            {tripsQ.data?.map(t => (
              <option key={t.id} value={t.id}>{t.code}{t.status === 'active' ? ' (текущий)' : ''}</option>
            ))}
          </select>
        </div>
      </div>

      {noTrips ? (
        <div className="card p-16 text-center">
          <MapPin className="w-12 h-12 text-ink-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold">У вас пока нет рейсов</h2>
          <p className="text-ink-400 text-sm mt-1">Карта банок станет доступна, как только вас включат в состав экипажа.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card overflow-hidden">
            <div
              className="relative aspect-[4/3] bg-gradient-to-br from-sky-100 via-sky-50 to-emerald-50"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)
                `,
                backgroundSize: '40px 40px',
              }}
            >
              <div className="absolute top-4 left-4 text-[11px] font-semibold text-ink-400 uppercase">Норвежское море</div>
              <div className="absolute top-1/3 right-1/4 text-[11px] font-semibold text-ink-400 uppercase">Баренцево море</div>
              <div className="absolute bottom-12 left-1/3 text-[11px] font-semibold text-ink-400 uppercase">Белое море</div>
              <div className="absolute top-4 right-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-soft text-xs font-bold">N↑</div>
              <div className="absolute bottom-4 left-4 text-xs text-ink-400 bg-white px-2 py-1 rounded shadow-soft">━━ 100 км</div>

              {routeBanks.length > 1 && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
                  {routeBanks.slice(1).map((b, idx) => {
                    const a = routeBanks[idx];
                    const pa = project(a);
                    const pb = project(b);
                    return <line key={b.id} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#1f5d70" strokeWidth="0.4" strokeDasharray="1.2,1" />;
                  })}
                </svg>
              )}

              {banksToShow.map(b => {
                const p = project(b);
                const isVisited = visitedBankIds.has(b.id);
                const isSelected = b.id === selectedBankId;
                return (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBankId(b.id)}
                    className="absolute -translate-x-1/2 -translate-y-full"
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  >
                    <div className={cn(
                      'flex flex-col items-center transition-transform group',
                      isSelected && 'scale-110'
                    )}>
                      <div className={cn(
                        'px-2 py-1 rounded-md text-[10px] font-semibold shadow-soft whitespace-nowrap mb-1',
                        isVisited ? 'bg-brand-700 text-white' : 'bg-white text-ink-700'
                      )}>
                        {b.name}
                      </div>
                      <MapPin className={cn(
                        'w-6 h-6 drop-shadow-md',
                        isVisited ? 'fill-brand-700 text-brand-700' : 'fill-white text-ink-300'
                      )} />
                    </div>
                  </button>
                );
              })}

              {isCrew && banksToShow.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-ink-400 bg-white/40 backdrop-blur-[1px]">
                  В этом рейсе вы ещё не посещали ни одной банки
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {selectedBank && (
              <div className="card p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="font-bold text-base">{selectedBank.name}</div>
                    <div className="text-xs text-ink-400">{selectedBank.sea}</div>
                  </div>
                  <button onClick={() => setSelectedBankId(null)} className="text-ink-400 hover:text-ink-700">×</button>
                </div>
                <div className="space-y-2 text-sm">
                  {selectedBank.latitude != null && (
                    <div className="flex justify-between"><span className="text-ink-500">Координаты</span><span className="font-medium">{selectedBank.latitude.toFixed(2)}°, {selectedBank.longitude?.toFixed(2)}°</span></div>
                  )}
                  {selectedBank.depth != null && (
                    <div className="flex justify-between"><span className="text-ink-500">Глубина</span><span className="font-medium">{selectedBank.depth} м</span></div>
                  )}
                  {selectedBankVisit && (
                    <>
                      <div className="flex justify-between"><span className="text-ink-500">Прибытие</span><span className="font-medium">{formatDate(selectedBankVisit.arrivalDate)}</span></div>
                      <div className="flex justify-between"><span className="text-ink-500">Отплытие</span><span className="font-medium">{selectedBankVisit.departureDate ? formatDate(selectedBankVisit.departureDate) : '—'}</span></div>
                      <div className="flex justify-between items-center"><span className="text-ink-500">Качество улова</span><span className={qualityLabel(selectedBankVisit.fishQuality).cls}><span className="dot" />{qualityLabel(selectedBankVisit.fishQuality).label}</span></div>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="card p-4">
              <div className="font-bold text-base mb-3">Легенда</div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 fill-brand-700 text-brand-700" />
                  <span className="text-ink-500">
                    {selectedTripId === 'all'
                      ? (isCrew ? 'Посещена в моих рейсах' : 'Посещена')
                      : 'Посещена в этом рейсе'}
                  </span>
                </div>
                {!isCrew && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 fill-white text-ink-300" />
                    <span className="text-ink-500">Не посещена</span>
                  </div>
                )}
                {routeBanks.length > 1 && (
                  <div className="flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-brand-700" />
                    <span className="text-ink-500">Маршрут рейса</span>
                  </div>
                )}
              </div>
            </div>

            <div className="card p-4">
              <div className="font-bold text-base mb-3">
                {isCrew ? 'Мои банки' : 'Все банки'} ({banksToShow.length})
              </div>
              <div className="space-y-1.5">
                {banksToShow.length === 0 && (
                  <div className="text-sm text-ink-400 py-3 text-center">Список пуст</div>
                )}
                {banksToShow.map(b => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBankId(b.id)}
                    className={cn(
                      'w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2',
                      selectedBankId === b.id
                        ? 'bg-brand-50 border border-brand-300'
                        : 'hover:bg-ink-50 border border-transparent'
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className={cn('w-4 h-4', visitedBankIds.has(b.id) ? 'text-brand-700' : 'text-ink-300')} />
                      <span className="font-medium truncate">{b.name}</span>
                    </span>
                    {visitedBankIds.has(b.id) && <span className="badge-active text-[10px]">Посещена</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
