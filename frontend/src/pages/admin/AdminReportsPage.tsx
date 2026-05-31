import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Calendar, FileBarChart, Fish, MapPin, TrendingUp, Users, Anchor, Waves } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { AdminHeader } from './shared';
import { cn } from '@/lib/utils';

const REPORTS = [
  { id: 'vessel-trips', title: 'По каждому катеру: даты выхода и улов', icon: Anchor, color: 'brand' },
  { id: 'top-by-species', title: 'Топ-катера по сорту рыбы за период', icon: Fish, color: 'emerald' },
  { id: 'banks-average', title: 'Средний улов по банкам за период', icon: MapPin, color: 'amber' },
  { id: 'above-average', title: 'Катера с уловом выше среднего по банке', icon: TrendingUp, color: 'violet' },
  { id: 'species-trips', title: 'Сорта и рейсы с их уловами', icon: Fish, color: 'sky' },
  { id: 'monthly', title: 'Динамика улова по месяцам', icon: Calendar, color: 'brand' },
  { id: 'crew-stats', title: 'Статистика по членам команды', icon: Users, color: 'emerald' },
  { id: 'quality-distribution', title: 'Распределение посещений по качеству улова', icon: BarChart3, color: 'amber' },
  { id: 'vessel-utilization', title: 'Загрузка катеров (дней в море)', icon: Waves, color: 'violet' },
  { id: 'catch-by-quality', title: 'Объём улова по качеству', icon: Fish, color: 'rose' },
  { id: 'fleet-summary', title: 'Сводка флотилии', icon: FileBarChart, color: 'brand' },
];

const COLOR_BG = {
  brand: 'bg-brand-50 text-brand-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  violet: 'bg-violet-50 text-violet-700',
  sky: 'bg-sky-50 text-sky-700',
  rose: 'bg-rose-50 text-rose-700',
};

export function AdminReportsPage() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  return (
    <div className="space-y-6">
      <AdminHeader title="Аналитические отчёты" subtitle="11 отчётов согласно техническому заданию" />

      <div className="card p-4 grid sm:grid-cols-3 gap-3">
        <div><label className="label text-xs">С даты</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} className="input" /></div>
        <div><label className="label text-xs">По дату</label><input type="date" value={to} onChange={e => setTo(e.target.value)} className="input" /></div>
        <button onClick={() => { setFrom(''); setTo(''); }} className="btn-outline self-end">Сбросить период</button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map(r => {
          const Icon = r.icon;
          return (
            <button
              key={r.id}
              onClick={() => setActiveId(r.id)}
              className={cn('card p-5 text-left hover:border-brand-200 transition-all group', activeId === r.id && 'border-brand-500 ring-1 ring-brand-300')}
            >
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-3', (COLOR_BG as any)[r.color])}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="font-semibold group-hover:text-brand-700">{r.title}</div>
              <div className="text-xs text-brand-700 mt-2 font-medium">Сформировать →</div>
            </button>
          );
        })}
      </div>

      {activeId && (
        <div className="card p-6">
          <ReportView reportId={activeId} from={from} to={to} />
        </div>
      )}
    </div>
  );
}

function ReportView({ reportId, from, to }: { reportId: string; from: string; to: string }) {
  const params: any = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data, isLoading } = useQuery({
    queryKey: ['report', reportId, params],
    queryFn: async () => (await api.get(`/reports/${reportId}`, { params })).data,
  });

  if (isLoading) return <div className="h-64 animate-pulse bg-ink-50 rounded-lg" />;
  if (!data) return null;

  const title = REPORTS.find(r => r.id === reportId)?.title;
  return (
    <div>
      <h2 className="font-bold text-xl mb-6">{title}</h2>
      {renderReport(reportId, data)}
    </div>
  );
}

function renderReport(id: string, data: any) {
  switch (id) {
    case 'vessel-trips': return <VesselTrips data={data.data} />;
    case 'top-by-species': return <TopBySpecies data={data.data} />;
    case 'banks-average': return <BanksAverage data={data.data} />;
    case 'above-average': return <AboveAverage data={data.data} average={data.average} />;
    case 'species-trips': return <SpeciesTrips data={data.data} />;
    case 'monthly': return <MonthlyChart data={data.data} />;
    case 'crew-stats': return <CrewStats data={data.data} />;
    case 'quality-distribution': return <QualityDistribution data={data.data} total={data.total} />;
    case 'vessel-utilization': return <VesselUtilization data={data.data} />;
    case 'catch-by-quality': return <CatchByQuality data={data.data} />;
    case 'fleet-summary': return <FleetSummaryReport data={data} />;
    default: return <pre>{JSON.stringify(data, null, 2)}</pre>;
  }
}

function Table({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full text-sm">{children}</table></div>;
}

function Th({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <th className={`text-left font-medium py-2 px-3 text-xs text-ink-400 uppercase ${className}`}>{children}</th>;
}

function VesselTrips({ data }: { data: any[] }) {
  return (
    <div className="space-y-6">
      {data.map(g => (
        <div key={g.vessel.id}>
          <div className="font-semibold text-base mb-2 flex items-center gap-2">
            <Anchor className="w-4 h-4 text-brand-700" /> {g.vessel.name} <span className="text-ink-400 text-sm font-normal">({g.vessel.type})</span>
          </div>
          <Table>
            <thead className="border-b border-ink-100"><tr><Th>Код</Th><Th>Выход</Th><Th>Возврат</Th><Th>Статус</Th><Th className="text-right">Улов, кг</Th></tr></thead>
            <tbody>
              {g.trips.map((t: any) => (
                <tr key={t.id} className="border-b border-ink-100">
                  <td className="py-2 px-3 font-semibold text-brand-700">{t.code}</td>
                  <td className="py-2 px-3">{new Date(t.departureDate).toLocaleDateString('ru-RU')}</td>
                  <td className="py-2 px-3">{t.returnDate ? new Date(t.returnDate).toLocaleDateString('ru-RU') : '—'}</td>
                  <td className="py-2 px-3">{t.status === 'active' ? 'Активный' : 'Завершён'}</td>
                  <td className="py-2 px-3 text-right font-semibold">{t.totalCatchKg.toLocaleString('ru-RU')}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      ))}
    </div>
  );
}

function TopBySpecies({ data }: { data: any[] }) {
  return (
    <div className="space-y-6">
      {data.map(s => (
        <div key={s.species.id}>
          <div className="font-semibold mb-2 flex items-center gap-2"><Fish className="w-4 h-4 text-emerald-600" /> {s.species.name}</div>
          <Table>
            <thead><tr><Th>#</Th><Th>Катер</Th><Th>Тип</Th><Th className="text-right">Улов, кг</Th></tr></thead>
            <tbody>
              {s.vessels.map((v: any, idx: number) => (
                <tr key={v.vesselId} className="border-b border-ink-100">
                  <td className="py-2 px-3 font-bold text-ink-400">{idx + 1}</td>
                  <td className="py-2 px-3 font-semibold">{v.vesselName}</td>
                  <td className="py-2 px-3 text-ink-500">{v.vesselType}</td>
                  <td className="py-2 px-3 text-right font-semibold">{v.weightKg.toLocaleString('ru-RU')}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      ))}
    </div>
  );
}

function BanksAverage({ data }: { data: any[] }) {
  return (
    <Table>
      <thead><tr><Th>Банка</Th><Th>Море</Th><Th>Посещений</Th><Th className="text-right">Суммарно, кг</Th><Th className="text-right">Средний, кг</Th></tr></thead>
      <tbody>
        {data.map(b => (
          <tr key={b.bank.id} className="border-b border-ink-100">
            <td className="py-2 px-3 font-semibold">{b.bank.name}</td>
            <td className="py-2 px-3 text-ink-500">{b.bank.sea || '—'}</td>
            <td className="py-2 px-3">{b.visitsCount}</td>
            <td className="py-2 px-3 text-right">{b.totalKg.toLocaleString('ru-RU')}</td>
            <td className="py-2 px-3 text-right font-bold text-brand-700">{Math.round(b.avgKg).toLocaleString('ru-RU')}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function AboveAverage({ data, average }: { data: any[]; average: number }) {
  return (
    <div className="space-y-4">
      <div className="bg-brand-50 rounded-lg px-4 py-3 text-sm text-brand-800">
        Среднее значение улова: <span className="font-bold">{Math.round(average).toLocaleString('ru-RU')} кг</span>
      </div>
      <Table>
        <thead><tr><Th>Катер</Th><Th>Тип</Th><Th>Рейсов</Th><Th className="text-right">Улов, кг</Th></tr></thead>
        <tbody>
          {data.map((v: any) => (
            <tr key={v.vessel.id} className="border-b border-ink-100">
              <td className="py-2 px-3 font-semibold">{v.vessel.name}</td>
              <td className="py-2 px-3 text-ink-500">{v.vessel.type}</td>
              <td className="py-2 px-3">{v.tripsCount}</td>
              <td className="py-2 px-3 text-right font-bold text-emerald-600">{v.totalKg.toLocaleString('ru-RU')}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function SpeciesTrips({ data }: { data: any[] }) {
  return (
    <div className="space-y-6">
      {data.map((s: any) => (
        <div key={s.species.id}>
          <div className="font-semibold mb-2 flex items-center gap-2"><Fish className="w-4 h-4 text-sky-600" /> {s.species.name}</div>
          <Table>
            <thead><tr><Th>Рейс</Th><Th>Катер</Th><Th>Выход</Th><Th className="text-right">Улов, кг</Th></tr></thead>
            <tbody>
              {s.trips.map((t: any) => (
                <tr key={t.trip.id} className="border-b border-ink-100">
                  <td className="py-2 px-3 font-semibold text-brand-700">{t.trip.code}</td>
                  <td className="py-2 px-3">{t.trip.vessel}</td>
                  <td className="py-2 px-3 text-ink-500">{new Date(t.trip.departureDate).toLocaleDateString('ru-RU')}</td>
                  <td className="py-2 px-3 text-right font-semibold">{t.weightKg.toLocaleString('ru-RU')}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      ))}
    </div>
  );
}

function MonthlyChart({ data }: { data: any[] }) {
  const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  const enriched = data.map(d => ({ ...d, label: `${months[Number(d.month.split('-')[1]) - 1]} ${d.month.split('-')[0]}` }));
  return (
    <div className="h-80">
      <ResponsiveContainer>
        <BarChart data={enriched}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
          <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}т` : v} />
          <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [v.toLocaleString('ru-RU') + ' кг', 'Улов']} />
          <Bar dataKey="kg" fill="#1f5d70" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CrewStats({ data }: { data: any[] }) {
  return (
    <Table>
      <thead><tr><Th>#</Th><Th>Сотрудник</Th><Th>Рейсов</Th><Th className="text-right">Улов, кг</Th></tr></thead>
      <tbody>
        {data.map((c: any, idx: number) => (
          <tr key={c.crewMember.id} className="border-b border-ink-100">
            <td className="py-2 px-3 font-bold text-ink-400">{idx + 1}</td>
            <td className="py-2 px-3 font-semibold">{c.crewMember.fullName}</td>
            <td className="py-2 px-3">{c.tripsCount}</td>
            <td className="py-2 px-3 text-right font-semibold">{c.totalKg.toLocaleString('ru-RU')}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function QualityDistribution({ data, total }: { data: any; total: number }) {
  const palette: Record<string, string> = { excellent: '#10B981', good: '#3B82F6', poor: '#F43F5E' };
  const items = [
    { name: 'Отличное', key: 'excellent', value: data.excellent },
    { name: 'Хорошее', key: 'good', value: data.good },
    { name: 'Плохое', key: 'poor', value: data.poor },
  ];
  return (
    <div className="grid md:grid-cols-2 gap-6 items-center">
      <div className="h-72">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={items} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100}>
              {items.map(i => <Cell key={i.key} fill={palette[i.key]} />)}
            </Pie>
            <Legend />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2">
        <div className="text-sm text-ink-400 mb-2">Всего посещений: <span className="font-bold text-ink-900">{total}</span></div>
        {items.map(i => (
          <div key={i.key} className="flex items-center justify-between bg-ink-50 rounded-lg px-4 py-3">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ background: palette[i.key] }} /> {i.name}</div>
            <div className="font-bold">{i.value} ({total ? Math.round((i.value / total) * 100) : 0}%)</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function VesselUtilization({ data }: { data: any[] }) {
  return (
    <Table>
      <thead><tr><Th>Катер</Th><Th>Тип</Th><Th>Рейсов</Th><Th className="text-right">Дней в море</Th></tr></thead>
      <tbody>
        {data.map((v: any) => (
          <tr key={v.vessel.id} className="border-b border-ink-100">
            <td className="py-2 px-3 font-semibold">{v.vessel.name}</td>
            <td className="py-2 px-3 text-ink-500">{v.vessel.type}</td>
            <td className="py-2 px-3">{v.trips}</td>
            <td className="py-2 px-3 text-right font-bold">{v.days}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function CatchByQuality({ data }: { data: any }) {
  const palette: Record<string, string> = { excellent: '#10B981', good: '#3B82F6', poor: '#F43F5E' };
  const items = [
    { name: 'Отличное', key: 'excellent', value: data.excellent },
    { name: 'Хорошее', key: 'good', value: data.good },
    { name: 'Плохое', key: 'poor', value: data.poor },
  ];
  return (
    <div className="h-80">
      <ResponsiveContainer>
        <BarChart data={items} layout="vertical">
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}т` : v} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#1F2937' }} />
          <Tooltip formatter={(v: number) => [v.toLocaleString('ru-RU') + ' кг', 'Улов']} />
          <Bar dataKey="value" radius={[0, 8, 8, 0]}>
            {items.map(i => <Cell key={i.key} fill={palette[i.key]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function FleetSummaryReport({ data }: { data: any }) {
  const items = [
    { label: 'Всего судов', value: data.total },
    { label: 'В море', value: data.atSea },
    { label: 'В порту', value: data.inPort },
    { label: 'На обслуживании', value: data.maintenance },
    { label: 'Улов за месяц, кг', value: data.monthCatchKg.toLocaleString('ru-RU') },
  ];
  return (
    <div className="grid sm:grid-cols-5 gap-3">
      {items.map(i => (
        <div key={i.label} className="bg-ink-50 rounded-lg p-4">
          <div className="text-xs text-ink-400">{i.label}</div>
          <div className="text-2xl font-bold mt-1">{i.value}</div>
        </div>
      ))}
    </div>
  );
}
