import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

export function AdminHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <Link to="/admin" className="text-sm text-brand-700 hover:underline flex items-center gap-1">
        <ChevronLeft className="w-4 h-4" /> Админ-панель
      </Link>
      <h1 className="text-3xl font-bold mt-2">{title}</h1>
      {subtitle && <p className="text-ink-400 mt-1">{subtitle}</p>}
    </div>
  );
}
