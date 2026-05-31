import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { VesselsPage } from '@/pages/VesselsPage';
import { VesselDetailsPage } from '@/pages/VesselDetailsPage';
import { TripsPage } from '@/pages/TripsPage';
import { TripDetailsPage } from '@/pages/TripDetailsPage';
import { CreateTripPage } from '@/pages/CreateTripPage';
import { BanksPage } from '@/pages/BanksPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ProfileEditPage } from '@/pages/ProfileEditPage';
import { AdminPage } from '@/pages/admin/AdminPage';
import { AdminVesselsPage } from '@/pages/admin/AdminVesselsPage';
import { AdminCrewPage } from '@/pages/admin/AdminCrewPage';
import { AdminBanksPage } from '@/pages/admin/AdminBanksPage';
import { AdminSpeciesPage } from '@/pages/admin/AdminSpeciesPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminTripsPage } from '@/pages/admin/AdminTripsPage';

function RequireAuth() {
  const user = useAuthStore(s => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireRole({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const user = useAuthStore(s => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/vessels" element={<VesselsPage />} />
          <Route path="/vessels/:id" element={<VesselDetailsPage />} />
          <Route path="/trips" element={<TripsPage />} />
          <Route path="/trips/new" element={<RequireRole roles={['captain', 'admin']}><CreateTripPage /></RequireRole>} />
          <Route path="/trips/:id" element={<TripDetailsPage />} />
          <Route path="/banks" element={<BanksPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/edit" element={<ProfileEditPage />} />
          <Route path="/admin" element={<RequireRole roles={['admin']}><AdminPage /></RequireRole>} />
          <Route path="/admin/vessels" element={<RequireRole roles={['admin']}><AdminVesselsPage /></RequireRole>} />
          <Route path="/admin/crew" element={<RequireRole roles={['admin']}><AdminCrewPage /></RequireRole>} />
          <Route path="/admin/banks" element={<RequireRole roles={['admin']}><AdminBanksPage /></RequireRole>} />
          <Route path="/admin/species" element={<RequireRole roles={['admin']}><AdminSpeciesPage /></RequireRole>} />
          <Route path="/admin/users" element={<RequireRole roles={['admin']}><AdminUsersPage /></RequireRole>} />
          <Route path="/admin/trips" element={<RequireRole roles={['admin']}><AdminTripsPage /></RequireRole>} />
          <Route path="/admin/reports" element={<RequireRole roles={['admin']}><AdminReportsPage /></RequireRole>} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
