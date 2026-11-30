import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordCard from '../../components/ChangePasswordCard';

export default function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-indigo-600" /> Platform & Security Settings
        </h1>
        <p className="text-sm text-slate-600">
          Manage your Super Admin account security and review active platform configuration.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm max-w-lg text-sm">
        <div className="text-xs font-semibold uppercase text-slate-500">Signed-in Admin</div>
        <div className="mt-1 font-semibold text-slate-900">{user?.name}</div>
        <div className="text-slate-600">{user?.email}</div>
      </div>

      <ChangePasswordCard />
    </div>
  );
}
