import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import type { User } from '@/lib/types';
import { initials, roleLabel } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import { AdminHeader } from './shared';

export function AdminUsersPage() {
  const qc = useQueryClient();
  const me = useAuthStore(s => s.user)!;
  const { data } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get<{ data: User[] }>('/admin/users')).data.data,
  });
  const blockM = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'block' | 'unblock' }) =>
      (await api.post(`/admin/users/${id}/${action}`)).data,
    onSuccess: () => { toast.success('Изменено'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: e => toast.error(extractError(e)),
  });
  const roleM = useMutation({
    mutationFn: async ({ id, role }: { id: number; role: string }) =>
      (await api.post(`/admin/users/${id}/role`, { role })).data,
    onSuccess: () => { toast.success('Роль обновлена'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: e => toast.error(extractError(e)),
  });

  return (
    <div className="space-y-6">
      <AdminHeader title="Пользователи" subtitle="Управление учётными записями" />
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-400 text-xs uppercase">
            <tr><th className="text-left py-3 px-4">Имя</th><th className="text-left py-3 px-4">Email</th><th className="text-left py-3 px-4">Роль</th><th className="text-left py-3 px-4">Статус</th><th></th></tr>
          </thead>
          <tbody>
            {data?.map(u => (
              <tr key={u.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="py-3 px-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-brand-700 text-white text-[10px] font-semibold flex items-center justify-center">{initials(u.fullName)}</div>
                  <span className="font-semibold">{u.fullName}</span>
                </td>
                <td className="py-3 px-4 text-ink-500">{u.email}</td>
                <td className="py-3 px-4">
                  <select value={u.role} onChange={e => roleM.mutate({ id: u.id, role: e.target.value })} disabled={u.id === me.id} className="text-xs px-2 py-1 border border-ink-200 rounded bg-white">
                    <option value="crew">Член команды</option>
                    <option value="captain">Капитан</option>
                    <option value="admin">Администратор</option>
                  </select>
                </td>
                <td className="py-3 px-4">
                  {u.isBlocked ? <span className="badge bg-rose-50 text-rose-700">Заблокирован</span> : <span className="badge bg-emerald-50 text-emerald-700">Активен</span>}
                </td>
                <td className="py-3 px-4 text-right">
                  {u.id !== me.id && (
                    u.isBlocked ? (
                      <button onClick={() => blockM.mutate({ id: u.id, action: 'unblock' })} className="btn-ghost p-2 text-emerald-600" title="Разблокировать"><Unlock className="w-4 h-4" /></button>
                    ) : (
                      <button onClick={() => blockM.mutate({ id: u.id, action: 'block' })} className="btn-ghost p-2 text-rose-600" title="Заблокировать"><Lock className="w-4 h-4" /></button>
                    )
                  )}
                  {u.role === 'admin' && <ShieldCheck className="w-4 h-4 text-brand-700 inline ml-2" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
