import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { CrewMember } from '@/lib/types';
import { initials } from '@/lib/utils';
import { AdminHeader } from './shared';

export function AdminCrewPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<CrewMember> | null>(null);
  const [search, setSearch] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-crew', search],
    queryFn: async () => (await api.get<{ data: CrewMember[] }>('/crew-members', { params: { search: search || undefined } })).data.data,
  });
  const saveM = useMutation({
    mutationFn: async (c: Partial<CrewMember>) => c.id ? (await api.patch(`/crew-members/${c.id}`, c)).data : (await api.post('/crew-members', c)).data,
    onSuccess: () => { toast.success('Сохранено'); qc.invalidateQueries({ queryKey: ['admin-crew'] }); setEditing(null); },
    onError: e => toast.error(extractError(e)),
  });
  const delM = useMutation({
    mutationFn: async (id: number) => api.delete(`/crew-members/${id}`),
    onSuccess: () => { toast.success('Удалено'); qc.invalidateQueries({ queryKey: ['admin-crew'] }); },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Члены команды" subtitle="Справочник сотрудников флотилии" />
      <div className="flex items-center gap-3">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по имени…" className="input flex-1 max-w-md" />
        <button onClick={() => setEditing({})} className="btn-primary"><Plus className="w-4 h-4" /> Добавить</button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-400 text-xs uppercase">
            <tr><th className="text-left py-3 px-4">Имя</th><th className="text-left py-3 px-4">Телефон</th><th className="text-left py-3 px-4">Адрес</th><th className="text-left py-3 px-4">Аккаунт</th><th className="text-left py-3 px-4">Рейсов</th><th></th></tr>
          </thead>
          <tbody>
            {data?.map(c => (
              <tr key={c.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="py-3 px-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-brand-700 text-white text-[10px] font-semibold flex items-center justify-center">{initials(c.fullName)}</div>
                  <span className="font-semibold">{c.fullName}</span>
                </td>
                <td className="py-3 px-4">{c.phone || '—'}</td>
                <td className="py-3 px-4 text-ink-500">{c.address || '—'}</td>
                <td className="py-3 px-4 text-ink-500">{c.user?.email || '—'}</td>
                <td className="py-3 px-4 font-medium">{c.tripsCount ?? 0}</td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => setEditing(c)} className="btn-ghost p-2"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => { if (confirm(`Удалить «${c.fullName}»?`)) delM.mutate(c.id); }} className="btn-ghost p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-ink-900/50 z-30 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-3 border-b border-ink-100">
              <h2 className="font-bold">{editing.id ? 'Редактировать' : 'Добавить'} члена команды</h2>
              <button onClick={() => setEditing(null)}><X className="w-5 h-5 text-ink-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div><label className="label">Полное имя *</label><input className="input" value={editing.fullName || ''} onChange={e => setEditing({ ...editing, fullName: e.target.value })} /></div>
              <div><label className="label">Телефон</label><input className="input" value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></div>
              <div><label className="label">Адрес</label><input className="input" value={editing.address || ''} onChange={e => setEditing({ ...editing, address: e.target.value })} /></div>
            </div>
            <div className="px-5 py-3 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="btn-outline">Отмена</button>
              <button onClick={() => saveM.mutate(editing)} disabled={!editing.fullName || saveM.isPending} className="btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
