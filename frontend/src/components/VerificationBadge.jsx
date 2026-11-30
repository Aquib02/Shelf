import { AlertTriangle, CheckCircle2, Clock, HelpCircle } from 'lucide-react';

const CONFIG = {
  verified: {
    label: 'Verified',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending Verification',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: Clock,
  },
  unverified: {
    label: 'Unverified',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    Icon: HelpCircle,
  },
  outdated: {
    label: 'Outdated',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertTriangle,
  },
};

export default function VerificationBadge({ status = 'unverified' }) {
  const cfg = CONFIG[status] || CONFIG.unverified;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}
