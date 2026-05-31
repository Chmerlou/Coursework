import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, CheckCircle2, ChevronLeft, Circle, Edit2, Fish, MapPin, Plus, Trash2, X } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { BankVisit, FishingBank, FishQuality, FishSpecies, Trip } from '@/lib/types';
import { formatDate, formatDateInput, formatKgPlain, initials, qualityLabel, tripStatusLabel } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';

export function TripDetailsPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user)!;
  const [bankVisitOpen, setBankVisitOpen] = useState(false);
  const [catchOpen, setCatchOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState<BankVisit | null>(null);

  const tripQ = useQuery({
    queryKey: ['trip', id],
    queryFn: async () => (await api.get<Trip>(`/trips/${id}`)).data,
    enabled: !!id,
  });

  const closeTrip = useMutation({
    mutationFn: async () => (await api.patch(`/trips/${id}/close`, { returnDate: new Date().toISOString() })).data,
    onSuccess: () => {
      toast.success('Рейс закрыт');
      qc.invalidateQueries({ queryKey: ['trip', id] });
      qc.invalidateQueries({ queryKey: ['trips'] });
      qc.invalidateQueries({ queryKey: ['vessels'] });
    },
    onError: e => toast.error(extractError(e)),
  });

  if (tripQ.isLoading) return <div className="card h-96 animate-pulse" />;
  const trip = tripQ.data;
  if (!trip) return <div className="text-center py-10 text-ink-400">Рейс не найден</div>;

  const totalKg = trip.totalCatchKg;
  const canEdit = (user.role === 'captain' || user.role === 'admin') && trip.status === 'active';

  // Build catches table from catchesBySpecies
  const speciesRows = Object.entries(trip.catchesBySpecies).sort(([, a], [, b]) => b - a);

  return (
    <div className="space-y-6">
      <Link to="/trips" className="text-sm text-brand-700 flex items-center gap-1 hover:underline">
        <ChevronLeft className="w-4 h-4" /> Флотилия / {trip.code}
      </Link>

      <div className="card p-6">
        <div className="grid lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{trip.code}</h1>
              <span className={tripStatusLabel(trip.status).cls}>
                <span className="dot" />
                {tripStatusLabel(trip.status).label}
              </span>
            </div>
            <div className="text-sm text-ink-500">
              Судно: <Link to={`/vessels/${trip.vessel.id}`} className="text-brand-700 font-medium hover:underline">{trip.vessel.name}</Link>
            </div>
            <div className="text-sm text-ink-500 mt-1">
              Капитан: <span className="font-medium text-ink-900">{trip.crew.find(c => c.position.name === 'Капитан')?.crewMember.fullName ?? '—'}</span>
            </div>
          </div>
          <FieldTile label="Выход" value={shortDate(trip.departureDate)} />
          <FieldTile label="Плановое возвращение" value={shortDate(trip.plannedReturn ?? trip.returnDate)} />
          <FieldTile label="Банок" value={trip.bankVisits.length} />
          <FieldTile label="Суммарный улов" value={<span className="text-brand-700">{formatKgPlain(totalKg)}</span>} />
        </div>

        {canEdit && (
          <div className="flex gap-3 mt-6 pt-6 border-t border-ink-100 flex-wrap">
            <button onClick={() => setBankVisitOpen(true)} className="btn-primary">
              <MapPin className="w-4 h-4" /> Посетить банку
            </button>
            <button onClick={() => setCatchOpen(true)} className="btn-outline">
              <Fish className="w-4 h-4" /> Зарегистрировать улов
            </button>
            <button
              onClick={() => {
                if (trip.catches.length === 0) {
                  toast.error('Сначала зарегистрируйте хотя бы один улов');
                  return;
                }
                if (confirm('Закрыть рейс? Это переведёт катер в порт.')) closeTrip.mutate();
              }}
              className="btn-outline border-rose-200 text-rose-600 hover:bg-rose-50"
            >
              Закрыть рейс
            </button>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4">Команда ({trip.crew.length})</h2>
          <div className="space-y-3">
            {trip.crew.map(c => (
              <div key={c.crewMemberId} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-brand-700 text-white text-xs font-semibold flex items-center justify-center">
                  {initials(c.crewMember.fullName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{shortName(c.crewMember.fullName)}</div>
                  <div className="text-xs text-ink-400">{c.position.name}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4">Посещённые банки</h2>
          <div className="relative">
            {trip.bankVisits.length === 0 && <div className="text-sm text-ink-400 py-4">Пока ни одной банки</div>}
            {trip.bankVisits.map((v, idx) => {
              const isLast = idx === trip.bankVisits.length - 1;
              const isCurrent = !v.departureDate;
              return (
                <div key={v.id} className="flex gap-3 pb-4 last:pb-0">
                  <div className="flex flex-col items-center">
                    {isCurrent ? (
                      <Circle className="w-6 h-6 text-brand-500" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                    )}
                    {!isLast && <div className="flex-1 w-0.5 bg-ink-200 my-1" />}
                  </div>
                  <div className="flex-1 pb-2">
                    <div className="flex items-center justify-between gap-2">
                      {canEdit ? (
                        <button
                          onClick={() => setEditingVisit(v)}
                          className="font-semibold text-sm text-brand-700 hover:text-brand-800 hover:underline flex items-center gap-1.5 group"
                        >
                          {v.bank.name}
                          <Edit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ) : (
                        <div className="font-semibold text-sm">{v.bank.name}</div>
                      )}
                      <span className={qualityLabel(v.fishQuality).cls}>
                        <span className="dot" />{qualityLabel(v.fishQuality).label}
                      </span>
                    </div>
                    <div className="text-xs text-ink-400 mt-1">
                      <span className="text-ink-500">Прибытие: <span className="font-medium text-ink-700">{formatDate(v.arrivalDate)}</span></span>
                      {v.departureDate ? (
                        <span className="ml-3 text-ink-500">Отплытие: <span className="font-medium text-ink-700">{formatDate(v.departureDate)}</span></span>
                      ) : (
                        <span className="ml-3 text-emerald-600 font-medium">Сейчас здесь</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4">Уловы по сортам</h2>
          {speciesRows.length === 0 && <div className="text-sm text-ink-400 py-4">Уловы пока не зарегистрированы</div>}
          {speciesRows.length > 0 && (
            <>
              <table className="w-full text-sm">
                <thead className="text-ink-400 text-xs uppercase">
                  <tr><th className="text-left font-medium pb-2">Сорт</th><th className="text-right font-medium pb-2">Кол-во, кг</th><th className="text-right font-medium pb-2">%</th></tr>
                </thead>
                <tbody>
                  {speciesRows.map(([species, kg]) => (
                    <tr key={species} className="border-t border-ink-100">
                      <td className="py-2">{species}</td>
                      <td className="py-2 text-right font-semibold">{Number(kg).toLocaleString('ru-RU')}</td>
                      <td className="py-2 text-right text-ink-400">{((kg / totalKg) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-100 font-bold text-brand-700">
                    <td className="py-2">Итого</td>
                    <td className="py-2 text-right">{Number(totalKg).toLocaleString('ru-RU')} кг</td>
                    <td className="py-2 text-right">100%</td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-4 space-y-2">
                {speciesRows.map(([species, kg]) => (
                  <div key={species}>
                    <div className="flex justify-between text-xs mb-1">
                      <span>{species}</span>
                      <span className="text-ink-400">{((kg / totalKg) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 bg-ink-100 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-700" style={{ width: `${(kg / totalKg) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {bankVisitOpen && (
        <BankVisitModal tripId={trip.id} onClose={() => setBankVisitOpen(false)} />
      )}
      {catchOpen && (
        <CatchModal tripId={trip.id} trip={trip} onClose={() => setCatchOpen(false)} />
      )}
      {editingVisit && (
        <EditBankVisitModal
          tripId={trip.id}
          visit={editingVisit}
          canDelete={trip.status === 'active'}
          onClose={() => setEditingVisit(null)}
        />
      )}
    </div>
  );
}

function shortDate(d: string | Date | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
}

function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts.slice(1).map(p => p[0] + '.').join('')}`;
}

function FieldTile({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <div className="text-xs text-ink-400">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function BankVisitModal({ tripId, onClose }: { tripId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [bankId, setBankId] = useState('');
  const [arrival, setArrival] = useState(formatDateInput(new Date()));
  const [departure, setDeparture] = useState('');
  const [quality, setQuality] = useState<'excellent' | 'good' | 'poor'>('excellent');

  const banksQ = useQuery({
    queryKey: ['banks'],
    queryFn: async () => (await api.get<{ data: FishingBank[] }>('/banks')).data.data,
  });

  const m = useMutation({
    mutationFn: async () => (await api.post(`/trips/${tripId}/visits`, {
      bankId: Number(bankId),
      arrivalDate: arrival,
      departureDate: departure || null,
      fishQuality: quality,
    })).data,
    onSuccess: () => {
      toast.success('Посещение банки добавлено');
      qc.invalidateQueries({ queryKey: ['trip', String(tripId)] });
      onClose();
    },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <ModalShell title="Посещение банки" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label">Рыболовная банка</label>
          <select value={bankId} onChange={e => setBankId(e.target.value)} className="input" required>
            <option value="">— выберите —</option>
            {banksQ.data?.map(b => <option key={b.id} value={b.id}>{b.name}{b.sea ? ` (${b.sea})` : ''}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Дата прихода</label>
            <input type="date" value={arrival} onChange={e => setArrival(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Дата отплытия</label>
            <input type="date" value={departure} onChange={e => setDeparture(e.target.value)} className="input" />
            <div className="text-xs text-ink-400 mt-1">Оставьте пустым, если ещё на банке</div>
          </div>
        </div>
        <div>
          <label className="label">Качество улова</label>
          <div className="space-y-2">
            {([
              { v: 'excellent', label: 'Отличное', sub: 'Высокая плотность, крупные особи' },
              { v: 'good', label: 'Хорошее', sub: 'Средняя плотность, нормальные показатели' },
              { v: 'poor', label: 'Плохое', sub: 'Низкая плотность, мелкие особи' },
            ] as const).map(opt => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setQuality(opt.v)}
                className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-colors ${quality === opt.v ? 'border-emerald-500 bg-emerald-50' : 'border-ink-100 bg-white'}`}
              >
                <div className="flex items-center gap-3">
                  {quality === opt.v ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-ink-300" />}
                  <div>
                    <div className="font-semibold text-sm">{opt.label}</div>
                    <div className="text-xs text-ink-400">{opt.sub}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3 pt-4 border-t border-ink-100">
          <button onClick={onClose} className="btn-outline flex-1">Отмена</button>
          <button onClick={() => m.mutate()} disabled={!bankId || m.isPending} className="btn-primary flex-1">
            <Check className="w-4 h-4" /> Сохранить
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function CatchModal({ tripId, trip, onClose }: { tripId: number; trip: Trip; onClose: () => void }) {
  const qc = useQueryClient();
  const speciesQ = useQuery({
    queryKey: ['species'],
    queryFn: async () => (await api.get<{ data: FishSpecies[] }>('/species')).data.data,
  });
  const [bankId, setBankId] = useState(trip.bankVisits[trip.bankVisits.length - 1]?.bankId ? String(trip.bankVisits[trip.bankVisits.length - 1].bankId) : '');
  const [speciesId, setSpeciesId] = useState('');
  const [weight, setWeight] = useState('');

  const m = useMutation({
    mutationFn: async () => (await api.post(`/trips/${tripId}/catches`, {
      bankId: bankId ? Number(bankId) : null,
      speciesId: Number(speciesId),
      weightKg: Number(weight),
    })).data,
    onSuccess: () => {
      toast.success('Улов записан');
      qc.invalidateQueries({ queryKey: ['trip', String(tripId)] });
      setSpeciesId(''); setWeight('');
    },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <ModalShell title="Регистрация улова" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label">Банка</label>
          <select value={bankId} onChange={e => setBankId(e.target.value)} className="input">
            <option value="">— общий улов по рейсу —</option>
            {trip.bankVisits.map(v => <option key={v.id} value={v.bankId}>{v.bank.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Сорт рыбы</label>
          <select value={speciesId} onChange={e => setSpeciesId(e.target.value)} className="input" required>
            <option value="">— выберите —</option>
            {speciesQ.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Вес улова, кг</label>
          <input type="number" min={0} step={0.01} value={weight} onChange={e => setWeight(e.target.value)} className="input" required placeholder="0.00" />
        </div>
        <div className="flex gap-3 pt-4 border-t border-ink-100">
          <button onClick={onClose} className="btn-outline flex-1">Закрыть</button>
          <button onClick={() => m.mutate()} disabled={!speciesId || !weight || m.isPending} className="btn-primary flex-1">
            <Plus className="w-4 h-4" /> Добавить улов
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function EditBankVisitModal({ tripId, visit, canDelete, onClose }: { tripId: number; visit: BankVisit; canDelete: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [arrival, setArrival] = useState(formatDateInput(visit.arrivalDate));
  const [departure, setDeparture] = useState(formatDateInput(visit.departureDate));
  const [quality, setQuality] = useState<FishQuality>(visit.fishQuality);
  const [notes, setNotes] = useState(visit.notes ?? '');
  const [stillHere, setStillHere] = useState(!visit.departureDate);

  const saveM = useMutation({
    mutationFn: async () => (await api.patch(`/trips/${tripId}/visits/${visit.id}`, {
      arrivalDate: arrival,
      departureDate: stillHere ? null : (departure || null),
      fishQuality: quality,
      notes: notes || null,
    })).data,
    onSuccess: () => {
      toast.success('Изменения сохранены');
      qc.invalidateQueries({ queryKey: ['trip', String(tripId)] });
      onClose();
    },
    onError: e => toast.error(extractError(e)),
  });

  const deleteM = useMutation({
    mutationFn: async () => (await api.delete(`/trips/${tripId}/visits/${visit.id}`)).data,
    onSuccess: () => {
      toast.success('Посещение банки удалено');
      qc.invalidateQueries({ queryKey: ['trip', String(tripId)] });
      onClose();
    },
    onError: e => toast.error(extractError(e)),
  });

  const bank = visit.bank;

  return (
    <ModalShell title={`Банка «${bank.name}»`} onClose={onClose}>
      <div className="space-y-4">
        <div className="bg-brand-50 rounded-lg p-4 space-y-1">
          <div className="font-bold text-base text-brand-900">{bank.name}</div>
          {bank.sea && <div className="text-xs text-ink-500">{bank.sea}</div>}
          {bank.latitude != null && (
            <div className="text-xs text-ink-500">Координаты: {bank.latitude.toFixed(2)}°, {bank.longitude?.toFixed(2)}°</div>
          )}
          {bank.depth != null && <div className="text-xs text-ink-500">Глубина: {bank.depth} м</div>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Дата прихода</label>
            <input type="date" value={arrival} onChange={e => setArrival(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Дата отплытия</label>
            <input
              type="date"
              value={departure}
              onChange={e => { setDeparture(e.target.value); if (e.target.value) setStillHere(false); }}
              disabled={stillHere}
              className="input disabled:bg-ink-50 disabled:cursor-not-allowed"
            />
            <label className="flex items-center gap-2 text-xs text-ink-500 mt-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={stillHere}
                onChange={e => { setStillHere(e.target.checked); if (e.target.checked) setDeparture(''); }}
                className="rounded text-brand-700"
              />
              Ещё на банке
            </label>
          </div>
        </div>

        <div>
          <label className="label">Качество улова</label>
          <div className="space-y-2">
            {([
              { v: 'excellent', label: 'Отличное', sub: 'Высокая плотность, крупные особи' },
              { v: 'good', label: 'Хорошее', sub: 'Средняя плотность, нормальные показатели' },
              { v: 'poor', label: 'Плохое', sub: 'Низкая плотность, мелкие особи' },
            ] as const).map(opt => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setQuality(opt.v)}
                className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-colors ${quality === opt.v ? 'border-emerald-500 bg-emerald-50' : 'border-ink-100 bg-white'}`}
              >
                <div className="flex items-center gap-3">
                  {quality === opt.v ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-ink-300" />}
                  <div>
                    <div className="font-semibold text-sm">{opt.label}</div>
                    <div className="text-xs text-ink-400">{opt.sub}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Комментарий (необязательно)</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            className="input"
            placeholder="Заметки по посещению банки…"
          />
        </div>

        <div className="flex gap-3 pt-4 border-t border-ink-100">
          {canDelete && (
            <button
              onClick={() => {
                if (confirm(`Удалить посещение банки «${bank.name}»?`)) deleteM.mutate();
              }}
              disabled={deleteM.isPending}
              className="btn-outline text-rose-600 border-rose-200 hover:bg-rose-50"
              title="Удалить посещение"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button onClick={onClose} className="btn-outline flex-1">Отмена</button>
          <button onClick={() => saveM.mutate()} disabled={!arrival || saveM.isPending} className="btn-primary flex-1">
            <Check className="w-4 h-4" /> Сохранить
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function ModalShell({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-30 bg-ink-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="bg-brand-700 text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold"><MapPin className="w-4 h-4" /> {title}</div>
          <button onClick={onClose} className="w-7 h-7 hover:bg-white/10 rounded-md flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
