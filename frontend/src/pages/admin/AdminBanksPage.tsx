import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { FishingBank } from '@/lib/types';
import { AdminHeader } from './shared';

export function AdminBanksPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<FishingBank> | null>(null);
  const { data } = useQuery({
    queryKey: ['admin-banks'],
    queryFn: async () => (await api.get<{ data: FishingBank[] }>('/banks')).data.data,
  });
  const saveM = useMutation({
    mutationFn: async (b: Partial<FishingBank>) => b.id ? (await api.patch(`/banks/${b.id}`, b)).data : (await api.post('/banks', b)).data,
    onSuccess: () => { toast.success('Сохранено'); qc.invalidateQueries({ queryKey: ['admin-banks'] }); setEditing(null); },
    onError: e => toast.error(extractError(e)),
  });
  const delM = useMutation({
    mutationFn: async (id: number) => api.delete(`/banks/${id}`),
    onSuccess: () => { toast.success('Удалено'); qc.invalidateQueries({ queryKey: ['admin-banks'] }); },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Промысловые банки" subtitle="Справочник районов промысла" />
      <div className="flex justify-end">
        <button onClick={() => setEditing({})} className="btn-primary"><Plus className="w-4 h-4" /> Добавить</button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-400 text-xs uppercase">
            <tr><th className="text-left py-3 px-4">Название</th><th className="text-left py-3 px-4">Море</th><th className="text-left py-3 px-4">Координаты</th><th className="text-left py-3 px-4">Глубина</th><th className="text-left py-3 px-4">Посещений</th><th></th></tr>
          </thead>
          <tbody>
            {data?.map(b => (
              <tr key={b.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="py-3 px-4 font-semibold">{b.name}</td>
                <td className="py-3 px-4">{b.sea || '—'}</td>
                <td className="py-3 px-4">{b.latitude ? `${b.latitude.toFixed(2)}°, ${b.longitude?.toFixed(2)}°` : '—'}</td>
                <td className="py-3 px-4">{b.depth ? `${b.depth} м` : '—'}</td>
                <td className="py-3 px-4">{b.visitsCount ?? 0}</td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => setEditing(b)} className="btn-ghost p-2"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => { if (confirm(`Удалить «${b.name}»?`)) delM.mutate(b.id); }} className="btn-ghost p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <BankForm initial={editing} onClose={() => setEditing(null)} onSave={(b) => saveM.mutate(b)} pending={saveM.isPending} />}
    </div>
  );
}

function BankForm({ initial, onClose, onSave, pending }: { initial: Partial<FishingBank>; onClose: () => void; onSave: (b: Partial<FishingBank>) => void; pending: boolean }) {
  const [form, setForm] = useState<Partial<FishingBank>>(initial);
  function up<K extends keyof FishingBank>(k: K, v: any) { setForm(p => ({ ...p, [k]: v })); }
  return (
    <div className="fixed inset-0 bg-ink-900/50 z-30 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-3 border-b border-ink-100">
          <h2 className="font-bold">{form.id ? 'Редактировать банку' : 'Добавить банку'}</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-ink-400" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="label">Название *</label><input className="input" value={form.name || ''} onChange={e => up('name', e.target.value)} /></div>
          <div><label className="label">Море</label><input className="input" value={form.sea || ''} onChange={e => up('sea', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Широта (°)</label><input type="number" step="0.01" className="input" value={form.latitude || ''} onChange={e => up('latitude', e.target.value ? Number(e.target.value) : null)} /></div>
            <div><label className="label">Долгота (°)</label><input type="number" step="0.01" className="input" value={form.longitude || ''} onChange={e => up('longitude', e.target.value ? Number(e.target.value) : null)} /></div>
          </div>
          <div><label className="label">Глубина, м</label><input type="number" className="input" value={form.depth || ''} onChange={e => up('depth', e.target.value ? Number(e.target.value) : null)} /></div>
          <div><label className="label">Описание</label><textarea rows={3} className="input" value={form.description || ''} onChange={e => up('description', e.target.value)} /></div>
        </div>
        <div className="px-5 py-3 border-t border-ink-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-outline">Отмена</button>
          <button onClick={() => onSave(form)} disabled={!form.name || pending} className="btn-primary">Сохранить</button>
        </div>
      </div>
    </div>
  );
}
