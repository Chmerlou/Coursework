import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Calendar, ChevronLeft, TrendingUp, Users } from 'lucide-react';
import { api } from '@/lib/api';
import type { Vessel } from '@/lib/types';
import { formatDate, formatKgPlain, tripStatusLabel, vesselStatusLabel } from '@/lib/utils';

export function VesselDetailsPage() {
  const { id } = useParams();
  const { data: v, isLoading } = useQuery({
    queryKey: ['vessel', id],
    queryFn: async () => (await api.get<Vessel>(`/vessels/${id}`)).data,
    enabled: !!id,
  });

  if (isLoading) return <div className="card h-96 animate-pulse" />;
  if (!v) return <div className="text-ink-400 text-center py-10">Катер не найден</div>;

  const activeTrip = v.trips?.find(t => t.status === 'active');

  return (
    <div className="space-y-6">
      <Link to="/vessels" className="text-sm text-brand-700 flex items-center gap-1 hover:underline">
        <ChevronLeft className="w-4 h-4" /> Флотилия / {v.name}
      </Link>

      <div className="card p-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-72 h-44 rounded-xl bg-gradient-to-br from-brand-100 to-brand-50 flex items-center justify-center">
            {v.photoUrl ? (
              <img src={v.photoUrl} alt={v.name} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <Anchor className="w-16 h-16 text-brand-300" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">{v.name}</h1>
                <p className="text-ink-400 mt-1">{v.type} {v.registrationNo && `· Рег. №${v.registrationNo}`}</p>
              </div>
              <span className={vesselStatusLabel(v.status).cls}>
                <span className="dot" />
                {vesselStatusLabel(v.status).label}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6">
              <InfoTile icon={<Anchor className="w-4 h-4 text-brand-700" />} value={`${v.displacementTons} т`} label="Водоизмещение" />
              <InfoTile icon={<Calendar className="w-4 h-4 text-brand-700" />} value={v.builtYear} label="Год постройки" />
              <InfoTile icon={<Users className="w-4 h-4 text-brand-700" />} value={`${v.crewCapacity ?? '—'} чел.`} label="Экипаж" />
            </div>

            {activeTrip && (
              <Link to={`/trips/${activeTrip.id}`} className="btn-primary mt-6 inline-flex">
                <TrendingUp className="w-4 h-4" /> Текущий рейс
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4">Технический паспорт</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
          <Row label="Тип судна" value={v.type} />
          <Row label="Год постройки" value={v.builtYear} />
          <Row label="Длина, м" value={v.lengthMeters} />
          <Row label="Водоизмещение, т" value={v.displacementTons.toLocaleString('ru-RU')} />
          <Row label="Порт приписки" value={v.homePort} />
          <Row label="Главный двигатель" value={v.engineModel} />
          <Row label="Мощность двигателя" value={v.enginePower ? `${v.enginePower} кВт` : null} />
          <Row label="Регистрационный №" value={v.registrationNo} />
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4">История рейсов</h2>
        {v.trips?.length === 0 && <div className="text-sm text-ink-400 py-6 text-center">У катера пока нет рейсов</div>}
        {v.trips && v.trips.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-ink-400 border-b border-ink-100">
                  <th className="text-left font-medium py-3 px-2 uppercase text-xs tracking-wide">Рейс</th>
                  <th className="text-left font-medium py-3 px-2 uppercase text-xs tracking-wide">Период</th>
                  <th className="text-left font-medium py-3 px-2 uppercase text-xs tracking-wide">Банки</th>
                  <th className="text-left font-medium py-3 px-2 uppercase text-xs tracking-wide">Улов</th>
                  <th className="text-left font-medium py-3 px-2 uppercase text-xs tracking-wide">Статус</th>
                </tr>
              </thead>
              <tbody>
                {v.trips!.map(t => (
                  <tr key={t.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50">
                    <td className="py-3 px-2">
                      <Link to={`/trips/${t.id}`} className="text-brand-700 font-semibold hover:underline">{t.code}</Link>
                    </td>
                    <td className="py-3 px-2 text-ink-500">
                      {formatDate(t.departureDate)} {t.returnDate ? `— ${formatDate(t.returnDate)}` : '— в процессе'}
                    </td>
                    <td className="py-3 px-2 font-medium">{t.banksCount}</td>
                    <td className="py-3 px-2 font-semibold">{formatKgPlain(t.totalCatchKg)}</td>
                    <td className="py-3 px-2">
                      <span className={tripStatusLabel(t.status).cls}>{tripStatusLabel(t.status).label}</span>
                    </td>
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

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="grid grid-cols-2 py-3 border-b border-ink-100 last:border-0">
      <span className="text-ink-500">{label}</span>
      <span className="font-medium">{value || '—'}</span>
    </div>
  );
}

function InfoTile({ icon, value, label }: { icon: React.ReactNode; value: any; label: string }) {
  return (
    <div className="bg-brand-50 rounded-lg p-3">
      <div className="flex items-center gap-2 text-xs text-ink-400">{icon}<span>{label}</span></div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}
