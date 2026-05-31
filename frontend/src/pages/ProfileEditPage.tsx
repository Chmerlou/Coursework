import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, Upload } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { initials } from '@/lib/utils';

export function ProfileEditPage() {
  const user = useAuthStore(s => s.user)!;
  const setUser = useAuthStore(s => s.setUser);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user.fullName,
    address: user.address ?? '',
    phone: user.phone ?? '',
    email: user.email,
  });

  const m = useMutation({
    mutationFn: async () => (await api.patch('/profile', {
      fullName: form.fullName,
      address: form.address || null,
      phone: form.phone || null,
    })).data,
    onSuccess: (updated) => {
      setUser(updated);
      toast.success('Профиль обновлён');
      navigate('/profile');
    },
    onError: e => toast.error(extractError(e)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    m.mutate();
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold mb-6">Редактирование профиля</h1>
        <form onSubmit={onSubmit} className="space-y-6">
          <div>
            <label className="label">Фото профиля</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-brand-700 text-white text-xl font-bold flex items-center justify-center">
                {initials(form.fullName)}
              </div>
              <div>
                <button type="button" className="btn-outline" disabled>
                  <Upload className="w-4 h-4" /> Загрузить фото
                </button>
                <div className="text-xs text-ink-400 mt-1">JPG, PNG до 5 МБ</div>
              </div>
            </div>
          </div>

          <div className="border-t border-ink-100 pt-6">
            <h2 className="font-bold mb-3">Личные данные</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Полное имя</label>
                <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Адрес проживания</label>
                <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="input" />
              </div>
            </div>
          </div>

          <div className="border-t border-ink-100 pt-6">
            <h2 className="font-bold mb-3">Контактная информация</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Телефон</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input" placeholder="+7 (XXX) XXX-XX-XX" />
                <div className="text-xs text-ink-400 mt-1">Формат: +7 (XXX) XXX-XX-XX</div>
              </div>
              <div>
                <label className="label">Электронная почта</label>
                <input value={form.email} disabled className="input bg-ink-50 cursor-not-allowed" />
                <div className="text-xs text-ink-400 mt-1">Email менять нельзя</div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-ink-100">
            <button type="button" onClick={() => navigate('/profile')} className="btn-outline">Отмена</button>
            <button type="submit" disabled={m.isPending} className="btn-primary">
              <Check className="w-4 h-4" /> {m.isPending ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
