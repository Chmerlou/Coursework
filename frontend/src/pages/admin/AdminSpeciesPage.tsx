import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, X, Fish } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { FishSpecies } from '@/lib/types';
import { AdminHeader } from './shared';

export function AdminSpeciesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<FishSpecies> | null>(null);
  const { data } = useQuery({
    queryKey: ['admin-species'],
    queryFn: async () => (await api.get<{ data: FishSpecies[] }>('/species')).data.data,
  });
  const saveM = useMutation({
    mutationFn: async (s: Partial<FishSpecies>) => s.id ? (await api.patch(`/species/${s.id}`, s)).data : (await api.post('/species', s)).data,
    onSuccess: () => { toast.success('Сохранено'); qc.invalidateQueries({ queryKey: ['admin-species'] }); setEditing(null); },
    onError: e => toast.error(extractError(e)),
  });
  const delM = useMutation({
    mutationFn: async (id: number) => api.delete(`/species/${id}`),
    onSuccess: () => { toast.success('Удалено'); qc.invalidateQueries({ queryKey: ['admin-species'] }); },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Сорта рыбы" subtitle="Справочник сортов" />
      <div className="flex justify-end">
        <button onClick={() => setEditing({})} className="btn-primary"><Plus className="w-4 h-4" /> Добавить</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {data?.map(s => (
          <div key={s.id} className="card p-4 flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center"><Fish className="w-5 h-5 text-emerald-600" /></div>
              <div>
                <div className="font-semibold">{s.name}</div>
                <div className="text-xs italic text-ink-400">{s.latinName || '—'}</div>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setEditing(s)} className="btn-ghost p-1.5"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => { if (confirm(`Удалить «${s.name}»?`)) delM.mutate(s.id); }} className="btn-ghost p-1.5 text-rose-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <div className="fixed inset-0 bg-ink-900/50 z-30 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-3 border-b border-ink-100">
              <h2 className="font-bold">{editing.id ? 'Редактировать сорт' : 'Добавить сорт'}</h2>
              <button onClick={() => setEditing(null)}><X className="w-5 h-5 text-ink-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="label">Название *</label><input className="input" value={editing.name || ''} onChange={e => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><label className="label">Латинское название</label><input className="input" value={editing.latinName || ''} onChange={e => setEditing({ ...editing, latinName: e.target.value })} /></div>
              <div><label className="label">Описание</label><textarea rows={3} className="input" value={editing.description || ''} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
            </div>
            <div className="px-5 py-3 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="btn-outline">Отмена</button>
              <button onClick={() => saveM.mutate(editing)} disabled={!editing.name || saveM.isPending} className="btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
