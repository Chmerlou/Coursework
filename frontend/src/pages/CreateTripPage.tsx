import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Anchor, ArrowRight, Check, ChevronLeft, Map, Plus, Users, X } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { CrewMember, Position, Vessel } from '@/lib/types';
import { formatDateInput, initials } from '@/lib/utils';
import { cn } from '@/lib/utils';

type CrewRow = { crewMemberId: number; positionId: number };

export function CreateTripPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1
  const [vesselId, setVesselId] = useState<number | null>(null);
  const [departureDate, setDepartureDate] = useState(formatDateInput(new Date()));
  const [plannedReturn, setPlannedReturn] = useState('');

  // Step 2
  const [crew, setCrew] = useState<CrewRow[]>([]);
  const [crewSearch, setCrewSearch] = useState('');

  // Step 3
  const [notes, setNotes] = useState('');

  const vesselsQ = useQuery({
    queryKey: ['vessels', 'in_port'],
    queryFn: async () => (await api.get<{ data: Vessel[] }>('/vessels', { params: { status: 'in_port' } })).data.data,
  });
  const positionsQ = useQuery({
    queryKey: ['positions'],
    queryFn: async () => (await api.get<{ data: Position[] }>('/positions')).data.data,
  });
  const crewMembersQ = useQuery({
    queryKey: ['crew-members', crewSearch],
    queryFn: async () => (await api.get<{ data: CrewMember[] }>('/crew-members', { params: { search: crewSearch || undefined } })).data.data,
  });

  const createTrip = useMutation({
    mutationFn: async () => (await api.post('/trips', {
      vesselId,
      departureDate,
      plannedReturn: plannedReturn || null,
      notes: notes || null,
      crew,
    })).data,
    onSuccess: (trip) => {
      toast.success('Рейс создан');
      navigate(`/trips/${trip.id}`);
    },
    onError: e => toast.error(extractError(e)),
  });

  function addCrew(memberId: number, positionId?: number) {
    if (crew.some(c => c.crewMemberId === memberId)) return;
    setCrew(prev => [...prev, { crewMemberId: memberId, positionId: positionId ?? (positionsQ.data?.find(p => p.name === 'Матрос')?.id ?? positionsQ.data?.[0]?.id ?? 1) }]);
  }
  function removeCrew(memberId: number) {
    setCrew(prev => prev.filter(c => c.crewMemberId !== memberId));
  }
  function updatePos(memberId: number, positionId: number) {
    setCrew(prev => prev.map(c => c.crewMemberId === memberId ? { ...c, positionId } : c));
  }

  function next() {
    if (step === 1) {
      if (!vesselId) { toast.error('Выберите катер'); return; }
      setStep(2);
    } else if (step === 2) {
      if (crew.length === 0) { toast.error('Добавьте хотя бы одного члена команды'); return; }
      setStep(3);
    }
  }
  function prev() { if (step > 1) setStep(prev => (prev - 1) as 1 | 2 | 3); }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/trips')} className="text-sm text-brand-700 flex items-center gap-1 hover:underline">
        <ChevronLeft className="w-4 h-4" /> К журналу рейсов
      </button>
      <h1 className="text-3xl font-bold">Создание нового рейса</h1>

      <Stepper step={step} />

      <div className="card p-6 max-w-3xl">
        {step === 1 && (
          <Step1
            vessels={vesselsQ.data ?? []}
            vesselId={vesselId}
            setVesselId={setVesselId}
            departureDate={departureDate}
            setDepartureDate={setDepartureDate}
            plannedReturn={plannedReturn}
            setPlannedReturn={setPlannedReturn}
          />
        )}
        {step === 2 && (
          <Step2
            crew={crew}
            crewMembers={crewMembersQ.data ?? []}
            positions={positionsQ.data ?? []}
            search={crewSearch}
            setSearch={setCrewSearch}
            addCrew={addCrew}
            removeCrew={removeCrew}
            updatePos={updatePos}
          />
        )}
        {step === 3 && (
          <Step3
            vessel={vesselsQ.data?.find(v => v.id === vesselId)}
            departureDate={departureDate}
            plannedReturn={plannedReturn}
            crew={crew}
            crewMembers={crewMembersQ.data ?? []}
            positions={positionsQ.data ?? []}
            notes={notes}
            setNotes={setNotes}
          />
        )}

        <div className="flex justify-between mt-8 pt-6 border-t border-ink-100">
          <button onClick={() => step === 1 ? navigate('/trips') : prev()} className="btn-outline">
            {step === 1 ? 'Отмена' : 'Назад'}
          </button>
          {step < 3 ? (
            <button onClick={next} className="btn-primary">
              Далее <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={() => createTrip.mutate()} disabled={createTrip.isPending} className="btn-primary">
              <Check className="w-4 h-4" /> Создать рейс
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const steps = [
    { n: 1, label: 'Катер', icon: <Anchor className="w-4 h-4" /> },
    { n: 2, label: 'Команда', icon: <Users className="w-4 h-4" /> },
    { n: 3, label: 'Маршрут', icon: <Map className="w-4 h-4" /> },
  ];
  return (
    <div className="flex items-center gap-2">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center flex-1">
          <div className={cn('flex items-center gap-3', step >= s.n ? 'text-brand-700' : 'text-ink-300')}>
            <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', step >= s.n ? 'bg-brand-700 text-white' : 'bg-ink-100')}>
              {step > s.n ? <Check className="w-5 h-5" /> : s.icon}
            </div>
            <div>
              <div className="text-xs uppercase font-semibold">Шаг {s.n}</div>
              <div className="font-bold">{s.label}</div>
            </div>
          </div>
          {i < steps.length - 1 && (
            <div className={cn('flex-1 h-0.5 mx-3', step > s.n ? 'bg-brand-700' : 'bg-ink-200')} />
          )}
        </div>
      ))}
    </div>
  );
}

function Step1({ vessels, vesselId, setVesselId, departureDate, setDepartureDate, plannedReturn, setPlannedReturn }: any) {
  return (
    <div>
      <h2 className="font-bold text-lg mb-4">Шаг 1. Выбор катера</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {vessels.length === 0 && <div className="text-ink-400 text-sm col-span-2 py-6 text-center">Нет катеров в порту</div>}
        {vessels.map((v: Vessel) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVesselId(v.id)}
            className={cn(
              'p-5 rounded-xl border-2 text-left transition-colors',
              vesselId === v.id ? 'border-brand-500 bg-brand-50' : 'border-ink-100 bg-white hover:border-brand-200'
            )}
          >
            <div className="h-20 rounded-lg bg-gradient-to-br from-brand-100 to-brand-50 flex items-center justify-center mb-3">
              <Anchor className="w-8 h-8 text-brand-300" />
            </div>
            <div className="font-semibold">{v.name}</div>
            <div className="text-xs text-ink-400 mt-0.5">{v.type} · {v.displacementTons} т · {v.crewCapacity ?? '—'} чел.</div>
            <span className="badge-port mt-2 inline-flex"><span className="dot" />В порту</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div>
          <label className="label">Плановая дата выхода</label>
          <input type="date" value={departureDate} onChange={e => setDepartureDate(e.target.value)} className="input" required />
        </div>
        <div>
          <label className="label">Плановая дата возвращения</label>
          <input type="date" value={plannedReturn} onChange={e => setPlannedReturn(e.target.value)} className="input" />
        </div>
      </div>
    </div>
  );
}

function Step2({ crew, crewMembers, positions, search, setSearch, addCrew, removeCrew, updatePos }: any) {
  const available = crewMembers.filter((m: CrewMember) => !crew.some((c: CrewRow) => c.crewMemberId === m.id));
  return (
    <div>
      <h2 className="font-bold text-lg mb-4">Шаг 2. Формирование команды</h2>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <label className="label">Поиск по справочнику</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Имя, фамилия…" className="input mb-3" />
          <div className="border border-ink-100 rounded-lg max-h-72 overflow-y-auto">
            {available.length === 0 && <div className="text-sm text-ink-400 py-6 text-center">Никого не найдено</div>}
            {available.map((m: CrewMember) => (
              <button
                key={m.id}
                type="button"
                onClick={() => addCrew(m.id)}
                className="w-full px-3 py-2 hover:bg-ink-50 text-left flex items-center gap-3 border-b border-ink-100 last:border-0"
              >
                <div className="w-8 h-8 rounded-md bg-brand-100 text-brand-700 text-xs font-semibold flex items-center justify-center">
                  {initials(m.fullName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{m.fullName}</div>
                  <div className="text-xs text-ink-400">{m.phone || '—'}</div>
                </div>
                <Plus className="w-4 h-4 text-brand-700" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Состав команды ({crew.length})</div>
          <div className="space-y-2">
            {crew.length === 0 && <div className="text-sm text-ink-400 text-center py-10 border-2 border-dashed border-ink-200 rounded-lg">Добавьте членов команды</div>}
            {crew.map((c: CrewRow) => {
              const m = crewMembers.find((cm: CrewMember) => cm.id === c.crewMemberId);
              if (!m) return null;
              return (
                <div key={c.crewMemberId} className="flex items-center gap-2 p-2 bg-ink-50 rounded-lg">
                  <div className="w-8 h-8 rounded-md bg-brand-700 text-white text-xs font-semibold flex items-center justify-center">
                    {initials(m.fullName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{m.fullName}</div>
                  </div>
                  <select value={c.positionId} onChange={e => updatePos(c.crewMemberId, Number(e.target.value))} className="text-xs px-2 py-1 rounded border border-ink-200 bg-white">
                    {positions.map((p: Position) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <button onClick={() => removeCrew(c.crewMemberId)} className="text-rose-500 hover:bg-rose-50 rounded-md p-1">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Step3({ vessel, departureDate, plannedReturn, crew, crewMembers, positions, notes, setNotes }: any) {
  return (
    <div>
      <h2 className="font-bold text-lg mb-4">Шаг 3. Подтверждение</h2>
      <div className="space-y-4">
        <div className="bg-brand-50 rounded-lg p-4">
          <div className="text-xs text-ink-400 uppercase mb-1">Катер</div>
          <div className="font-bold text-lg">{vessel?.name}</div>
          <div className="text-sm text-ink-500">{vessel?.type} · {vessel?.displacementTons} т</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-ink-50 rounded-lg p-3">
            <div className="text-xs text-ink-400">Дата выхода</div>
            <div className="font-bold">{new Date(departureDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
          </div>
          <div className="bg-ink-50 rounded-lg p-3">
            <div className="text-xs text-ink-400">Плановое возвращение</div>
            <div className="font-bold">{plannedReturn ? new Date(plannedReturn).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}</div>
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-400 uppercase mb-2">Команда</div>
          <div className="space-y-1.5">
            {crew.map((c: CrewRow) => {
              const m = crewMembers.find((cm: CrewMember) => cm.id === c.crewMemberId);
              const pos = positions.find((p: Position) => p.id === c.positionId);
              if (!m) return null;
              return (
                <div key={c.crewMemberId} className="flex items-center gap-3 text-sm">
                  <div className="w-6 h-6 rounded-md bg-brand-700 text-white text-[10px] font-semibold flex items-center justify-center">
                    {initials(m.fullName)}
                  </div>
                  <span className="font-medium">{m.fullName}</span>
                  <span className="text-ink-400">— {pos?.name}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <label className="label">Заметки (необязательно)</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="input" placeholder="Комментарии к рейсу…" />
        </div>
      </div>
    </div>
  );
}
