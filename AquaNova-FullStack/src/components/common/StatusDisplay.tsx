import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Info,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import {
  IssueStatus,
  PriorityLevel,
  STATUS_LABELS,
} from '../../types/aquanova';
import { useAquaNova } from '../../context/AquaNovaContext';
import { resolveMediaUrl } from '../../services/apiClient';

export const AquaNovaMark: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#00B4D8] text-[#071B2B]">
      <Droplets className="w-4 h-4 stroke-[2.25]" />
    </span>
    <span
      className={`font-display font-bold text-lg tracking-tight ${
        dark ? 'text-white' : 'text-[#071B2B]'
      }`}
    >
      AquaNova
    </span>
  </span>
);

export const PriorityBadge: React.FC<{
  priority: PriorityLevel;
  resolved?: boolean;
}> = ({ priority, resolved = false }) => {
  if (resolved) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-[#2563EB]/10 text-[#2563EB] border border-[#2563EB]/25 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Resolved</span>
      </span>
    );
  }

  const config: Record<
    PriorityLevel,
    { label: string; classes: string; icon: React.ReactNode }
  > = {
    HIGH: {
      label: 'High Priority',
      classes: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
    },
    MEDIUM: {
      label: 'Medium Priority',
      classes: 'bg-[#F59E0B]/12 text-[#B45309] border-[#F59E0B]/30',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    LOW: {
      label: 'Low Priority',
      classes: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
      icon: <Info className="w-3.5 h-3.5" />,
    },
  };

  const c = config[priority];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 ${c.classes}`}
    >
      {c.icon}
      <span>{c.label}</span>
    </span>
  );
};

export const StatusBadge: React.FC<{ status: IssueStatus }> = ({ status }) => {
  const styles: Record<IssueStatus, { cls: string; icon: React.ReactNode }> = {
    SUBMITTED: {
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    UNDER_REVIEW: {
      cls: 'bg-[#00B4D8]/10 text-[#0284C7] border-[#00B4D8]/30',
      icon: <Info className="w-3.5 h-3.5" />,
    },
    ASSIGNED: {
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: <Wrench className="w-3.5 h-3.5" />,
    },
    ACCEPTED: {
      cls: 'bg-teal-50 text-teal-700 border-teal-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    INSPECTING: {
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <AlertCircle className="w-3.5 h-3.5" />,
    },
    IN_PROGRESS: {
      cls: 'bg-[#00D6B5]/15 text-[#0F766E] border-[#00D6B5]/40',
      icon: <Wrench className="w-3.5 h-3.5" />,
    },
    RESOLVED: {
      cls: 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/25',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
  };

  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 ${s.cls}`}
    >
      {s.icon}
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
};

export const ResilientImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = '', fallbackLabel = 'Evidence photo unavailable' }) => {
  const [failed, setFailed] = React.useState(false);
  const resolvedSrc = resolveMediaUrl(src);

  React.useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E6F2F8] to-[#D4E8F2] text-[#102C40] p-4 ${className}`}
      >
        <Droplets className="w-7 h-7 text-[#00B4D8] mb-1.5" />
        <span className="text-xs font-medium text-center text-[#152D3C]/70">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAquaNova();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />,
          error: <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />,
          info: <Info className="w-4 h-4 text-[#00B4D8] shrink-0 mt-0.5" />,
        };
        return (
          <div
            key={t.id}
            className="pointer-events-auto bg-white border border-[#D4E2EC] rounded-xl shadow-lg p-3.5 flex items-start gap-3 transition-all duration-150"
          >
            {iconMap[t.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#071B2B] leading-snug">{t.title}</p>
              {t.message && (
                <p className="text-xs text-[#152D3C]/75 mt-0.5 leading-relaxed">{t.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-[#071B2B]/55 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-[#D4E2EC] rounded-xl max-w-md w-full p-6 shadow-xl">
        <h3 className="font-display text-lg font-bold text-[#071B2B]">{title}</h3>
        <p className="text-sm text-[#152D3C]/80 mt-2 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[#152D3C] border border-[#D4E2EC] hover:bg-[#F4F8FB] transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
              destructive
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#071B2B] hover:bg-[#102C40]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
