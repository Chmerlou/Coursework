import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Anchor, X } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { Vessel } from '@/lib/types';
import { vesselStatusLabel } from '@/lib/utils';
import { AdminHeader } from './shared';

type FormState = Partial<Vessel>;

export function AdminVesselsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<FormState | null>(null);

  const { data } = useQuery({
    queryKey: ['admin-vessels'],
    queryFn: async () => (await api.get<{ data: Vessel[] }>('/vessels')).data.data,
  });

  const saveM = useMutation({
    mutationFn: async (v: FormState) => {
      if (v.id) return (await api.patch(`/vessels/${v.id}`, v)).data;
      return (await api.post('/vessels', v)).data;
    },
    onSuccess: () => { toast.success('Сохранено'); qc.invalidateQueries({ queryKey: ['admin-vessels'] }); setEditing(null); },
    onError: e => toast.error(extractError(e)),
  });
  const delM = useMutation({
    mutationFn: async (id: number) => api.delete(`/vessels/${id}`),
    onSuccess: () => { toast.success('Удалено'); qc.invalidateQueries({ queryKey: ['admin-vessels'] }); },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Катера" subtitle="Управление флотилией" />
      <div className="flex justify-end">
        <button onClick={() => setEditing({ status: 'in_port', displacementTons: 500, builtYear: 2020 })} className="btn-primary">
          <Plus className="w-4 h-4" /> Добавить катер
        </button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-400 text-xs uppercase">
            <tr>
              <th className="text-left py-3 px-4">Название</th>
              <th className="text-left py-3 px-4">Тип</th>
              <th className="text-left py-3 px-4">Вод-ние</th>
              <th className="text-left py-3 px-4">Год</th>
              <th className="text-left py-3 px-4">Порт</th>
              <th className="text-left py-3 px-4">Статус</th>
              <th className="text-right py-3 px-4">Действия</th>
            </tr>
          </thead>
          <tbody>
            {data?.map(v => (
              <tr key={v.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="py-3 px-4 font-semibold flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-brand-700" />{v.name}
                </td>
                <td className="py-3 px-4">{v.type}</td>
                <td className="py-3 px-4">{v.displacementTons} т</td>
                <td className="py-3 px-4">{v.builtYear}</td>
                <td className="py-3 px-4">{v.homePort || '—'}</td>
                <td className="py-3 px-4"><span className={vesselStatusLabel(v.status).cls}><span className="dot" />{vesselStatusLabel(v.status).label}</span></td>
                <td className="py-3 px-4">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => setEditing(v)} className="btn-ghost p-2"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => { if (confirm(`Удалить катер «${v.name}»?`)) delM.mutate(v.id); }} className="btn-ghost p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <VesselFormModal initial={editing} onClose={() => setEditing(null)} onSave={v => saveM.mutate(v)} pending={saveM.isPending} />}
    </div>
  );
}

function VesselFormModal({ initial, onClose, onSave, pending }: { initial: FormState; onClose: () => void; onSave: (v: FormState) => void; pending: boolean }) {
  const [form, setForm] = useState<FormState>(initial);
  function up<K extends keyof FormState>(k: K, v: FormState[K]) { setForm(p => ({ ...p, [k]: v })); }
  return (
    <div className="fixed inset-0 bg-ink-900/50 z-30 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl">
        <div className="flex items-center justify-between px-5 py-3 border-b border-ink-100">
          <h2 className="font-bold">{form.id ? `Редактирование «${initial.name}»` : 'Добавить катер'}</h2>
          <button onClick={onClose} className="text-ink-400"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
          <Field label="Название" required><input className="input" value={form.name || ''} onChange={e => up('name', e.target.value)} /></Field>
          <Field label="Тип" required>
            <select className="input" value={form.type || 'Траулер'} onChange={e => up('type', e.target.value)}>
              <option value="Траулер">Траулер</option>
              <option value="Сейнер">Сейнер</option>
              <option value="Ярусоловный">Ярусоловный</option>
            </select>
          </Field>
          <Field label="Регистрационный №"><input className="input" value={form.registrationNo || ''} onChange={e => up('registrationNo', e.target.value)} /></Field>
          <Field label="Водоизмещение, т" required><input type="number" className="input" value={form.displacementTons || ''} onChange={e => up('displacementTons', Number(e.target.value))} /></Field>
          <Field label="Год постройки" required><input type="number" className="input" value={form.builtYear || ''} onChange={e => up('builtYear', Number(e.target.value))} /></Field>
          <Field label="Длина, м"><input type="number" className="input" value={form.lengthMeters || ''} onChange={e => up('lengthMeters', Number(e.target.value))} /></Field>
          <Field label="Порт приписки"><input className="input" value={form.homePort || ''} onChange={e => up('homePort', e.target.value)} /></Field>
          <Field label="Экипаж, чел."><input type="number" className="input" value={form.crewCapacity || ''} onChange={e => up('crewCapacity', Number(e.target.value))} /></Field>
          <Field label="Двигатель"><input className="input" value={form.engineModel || ''} onChange={e => up('engineModel', e.target.value)} /></Field>
          <Field label="Мощность, кВт"><input type="number" className="input" value={form.enginePower || ''} onChange={e => up('enginePower', Number(e.target.value))} /></Field>
          <Field label="Статус">
            <select className="input" value={form.status || 'in_port'} onChange={e => up('status', e.target.value as any)}>
              <option value="in_port">В порту</option>
              <option value="at_sea">В море</option>
              <option value="maintenance">На обслуживании</option>
            </select>
          </Field>
        </div>
        <div className="px-5 py-3 border-t border-ink-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-outline">Отмена</button>
          <button onClick={() => onSave(form)} disabled={pending || !form.name || !form.type} className="btn-primary">Сохранить</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <div><label className="label">{label}{required && ' *'}</label>{children}</div>;
}
