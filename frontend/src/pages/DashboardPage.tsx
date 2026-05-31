import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Plus, Waves, Wrench, Fish, MapPin, Users, Clock, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/stores/auth';
import { api } from '@/lib/api';
import type { Vessel, TripSummary, FleetSummary } from '@/lib/types';
import { formatDate, formatDateShort, formatKg, tripStatusLabel, vesselStatusLabel } from '@/lib/utils';

export function DashboardPage() {
  const user = useAuthStore(s => s.user)!;
  if (user.role === 'captain') return <CaptainDashboard />;
  return <CrewDashboard />;
}

function CrewDashboard() {
  const user = useAuthStore(s => s.user)!;
  const today = new Date();

  const vesselsQ = useQuery({
    queryKey: ['vessels'],
    queryFn: async () => (await api.get<{ data: Vessel[] }>('/vessels')).data.data,
  });
  const tripsQ = useQuery({
    queryKey: ['trips', 'mine'],
    queryFn: async () => (await api.get<{ data: TripSummary[] }>('/trips', { params: { mine: true } })).data.data,
  });
  const summaryQ = useQuery({
    queryKey: ['fleet-summary'],
    queryFn: async () => (await api.get<FleetSummary>('/reports/fleet-summary')).data,
  });

  const greetingName = user.fullName.split(/\s+/)[0];
  const subtitle = (() => {
    const myRole = user.role === 'captain' ? 'Капитан' : 'Член команды';
    const myVessel = vesselsQ.data?.[0]?.name || '';
    return `${myRole}${myVessel ? ' · ' + myVessel : ''} · ${today.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}`;
  })();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Добро пожаловать, {greetingName}</h1>
        <p className="text-ink-400 mt-1 capitalize">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Anchor className="w-5 h-5 text-brand-700" />}
          iconBg="bg-brand-50"
          value={summaryQ.data?.total ?? '—'}
          label="Всего судов"
          sub="в флотилии"
        />
        <StatCard
          icon={<Waves className="w-5 h-5 text-emerald-600" />}
          iconBg="bg-emerald-50"
          value={summaryQ.data?.atSea ?? '—'}
          label="В море"
          sub="сейчас"
        />
        <StatCard
          icon={<Wrench className="w-5 h-5 text-amber-600" />}
          iconBg="bg-amber-50"
          value={summaryQ.data?.maintenance ?? '—'}
          label="На обслуживании"
          sub={summaryQ.data?.maintenance === 1 ? 'судно' : 'судна'}
        />
        <StatCard
          icon={<Fish className="w-5 h-5 text-violet-600" />}
          iconBg="bg-violet-50"
          value={summaryQ.data ? formatKg(summaryQ.data.monthCatchKg) : '—'}
          label="Улов за месяц"
          sub="суммарный"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Флотилия</h2>
            <Link to="/vessels" className="text-sm text-brand-600 font-medium hover:underline flex items-center gap-1">
              Все суда <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {vesselsQ.data?.slice(0, 4).map(v => (
              <VesselMiniCard key={v.id} vessel={v} />
            ))}
            {vesselsQ.isLoading && Array(4).fill(0).map((_, i) => <div key={i} className="card h-56 animate-pulse" />)}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Мои рейсы</h2>
            <Link to="/trips" className="text-sm text-brand-600 font-medium hover:underline flex items-center gap-1">
              Все <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {tripsQ.data?.length === 0 && (
              <div className="card p-6 text-center text-ink-400 text-sm">У вас пока нет рейсов</div>
            )}
            {tripsQ.data?.slice(0, 4).map(t => (
              <Link to={`/trips/${t.id}`} key={t.id} className="card p-4 block hover:border-brand-200 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="font-semibold text-sm">{t.code}</div>
                  <span className={tripStatusLabel(t.status).cls}>
                    <span className="dot" />
                    {tripStatusLabel(t.status).label}
                  </span>
                </div>
                <div className="text-sm text-ink-500">{t.vessel?.name}</div>
                <div className="text-xs text-ink-400 mt-1">
                  {formatDateShort(t.departureDate)} {t.returnDate ? `— ${formatDateShort(t.returnDate)}` : '— в процессе'}
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-100">
                  <span className="text-xs text-ink-400">{t.banksCount} банк{plural(t.banksCount, '', 'и', 'ов')}</span>
                  <span className="text-sm font-semibold text-brand-700">{formatKg(t.totalCatchKg)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CaptainDashboard() {
  const user = useAuthStore(s => s.user)!;
  const tripsQ = useQuery({
    queryKey: ['trips', 'mine-captain'],
    queryFn: async () => (await api.get<{ data: TripSummary[] }>('/trips', { params: { mine: true } })).data.data,
  });
  const vesselsQ = useQuery({
    queryKey: ['vessels'],
    queryFn: async () => (await api.get<{ data: Vessel[] }>('/vessels')).data.data,
  });

  const activeTrip = tripsQ.data?.find(t => t.status === 'active');
  const availableVessels = vesselsQ.data?.filter(v => v.status === 'in_port') ?? [];
  const greetingName = user.fullName.split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Добро пожаловать, {greetingName}</h1>
          <p className="text-ink-400 mt-1">Капитан · {activeTrip?.vessel?.name || 'нет активного рейса'}</p>
        </div>
        <Link to="/trips/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Создать рейс
        </Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          {activeTrip ? (
            <ActiveTripBlock trip={activeTrip} />
          ) : (
            <div className="text-center py-12">
              <Anchor className="w-12 h-12 text-ink-300 mx-auto mb-3" />
              <h3 className="text-lg font-semibold">Нет активного рейса</h3>
              <p className="text-ink-400 text-sm mt-1">Создайте новый рейс, чтобы начать промысел</p>
              <Link to="/trips/new" className="btn-primary mt-6 inline-flex">
                <Plus className="w-4 h-4" /> Создать рейс
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Доступные катера</h2>
            <span className="text-sm text-ink-400">{availableVessels.length} в порту</span>
          </div>
          <div className="space-y-3">
            {availableVessels.slice(0, 4).map(v => (
              <Link to={`/vessels/${v.id}`} key={v.id} className="card p-4 block hover:border-brand-200">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{v.name}</div>
                    <div className="text-xs text-ink-400 mt-0.5">{v.type} · {v.displacementTons} т</div>
                  </div>
                  <span className={vesselStatusLabel(v.status).cls}>
                    <span className="dot" />
                    {vesselStatusLabel(v.status).label}
                  </span>
                </div>
              </Link>
            ))}
            <Link to="/trips/new" className="card p-4 flex items-center justify-center gap-2 text-brand-600 font-medium border-dashed hover:bg-brand-50">
              <Plus className="w-4 h-4" /> Создать новый рейс
            </Link>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4">Последние события</h2>
        <div className="space-y-3">
          {tripsQ.data?.slice(0, 5).map(t => (
            <div key={t.id} className="flex items-center gap-3 py-2">
              <span className={`w-2 h-2 rounded-full ${t.status === 'active' ? 'bg-emerald-500' : 'bg-ink-300'}`} />
              <div className="flex-1 text-sm">
                {t.status === 'active' ? 'Активный рейс' : 'Завершённый рейс'} <span className="font-semibold">{t.code}</span> на катере <span className="font-semibold">{t.vessel?.name}</span>
              </div>
              <span className="text-xs text-ink-400">{formatDate(t.departureDate)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ActiveTripBlock({ trip }: { trip: TripSummary }) {
  const tripQ = useQuery({
    queryKey: ['trip', trip.id],
    queryFn: async () => (await api.get(`/trips/${trip.id}`)).data,
  });

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="text-xs text-ink-400 uppercase font-semibold tracking-wider">Активный рейс</div>
          <h3 className="text-2xl font-bold mt-1">{trip.code}</h3>
          <div className="text-sm text-ink-400 mt-1">{trip.vessel?.name}</div>
        </div>
        <span className={tripStatusLabel(trip.status).cls}>
          <span className="dot" />
          {tripStatusLabel(trip.status).label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <Metric label="Дней в море" icon={<Clock className="w-4 h-4" />} value={daysAtSea(trip.departureDate)} />
        <Metric label="Банок" icon={<MapPin className="w-4 h-4" />} value={trip.banksCount} />
        <Metric label="Экипаж" icon={<Users className="w-4 h-4" />} value={tripQ.data?.crew?.length ?? '—'} suffix="чел." />
        <Metric label="Улов" icon={<Fish className="w-4 h-4" />} value={formatKg(trip.totalCatchKg)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to={`/trips/${trip.id}`} className="btn-primary">
          <MapPin className="w-4 h-4" /> Открыть рейс
        </Link>
      </div>
    </div>
  );
}

function Metric({ label, value, icon, suffix }: { label: string; value: any; icon?: React.ReactNode; suffix?: string }) {
  return (
    <div className="bg-ink-50 rounded-lg p-3">
      <div className="text-xs text-ink-400 flex items-center gap-1.5">{icon}{label}</div>
      <div className="text-xl font-bold mt-1">{value}{suffix && <span className="text-sm font-normal text-ink-400 ml-1">{suffix}</span>}</div>
    </div>
  );
}

function daysAtSea(departure: string): number {
  const d = new Date(departure);
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function StatCard({ icon, iconBg, value, label, sub }: { icon: React.ReactNode; iconBg: string; value: any; label: string; sub: string }) {
  return (
    <div className="card p-5">
      <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center mb-3`}>{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm font-medium text-ink-700">{label}</div>
      <div className="text-xs text-ink-400 mt-0.5">{sub}</div>
    </div>
  );
}

function VesselMiniCard({ vessel }: { vessel: Vessel }) {
  const status = vesselStatusLabel(vessel.status);
  return (
    <Link to={`/vessels/${vessel.id}`} className="card p-5 block hover:border-brand-200 transition-colors group">
      <div className="flex items-start justify-between mb-8">
        <div className="w-12 h-12 rounded-lg bg-brand-50 flex items-center justify-center">
          <Anchor className="w-6 h-6 text-brand-700" />
        </div>
        <span className={status.cls}>
          <span className="dot" />
          {status.label}
        </span>
      </div>
      <div className="font-semibold text-base group-hover:text-brand-700 transition-colors">{vessel.name}</div>
      <div className="text-xs text-ink-400 mt-0.5">{vessel.type} · {vessel.displacementTons} т</div>
      <div className="mt-4 pt-3 border-t border-ink-100 flex items-center justify-between text-xs">
        {vessel.currentCaptain ? (
          <span className="text-ink-400"><span className="text-ink-700 font-medium">Капитан:</span> {vessel.currentCaptain.split(' ')[0]} {vessel.currentCaptain.split(' ')[1]?.[0]}.</span>
        ) : (
          <span className="text-ink-400">Свободно</span>
        )}
        <span className="text-ink-400">{vessel.homePort}</span>
      </div>
    </Link>
  );
}
