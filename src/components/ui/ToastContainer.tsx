import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'animate-fade-in flex items-center gap-2.5 rounded-lg border border-[#ECEEF2] bg-white px-3.5 py-2.5 text-[13px] text-[#20242C] shadow-[0_6px_20px_rgba(32,36,44,0.08)]'
          )}
        >
          {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F7A54]" />}
          {toast.tone === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-[#B23A48]" />}
          {toast.tone === 'warning' && <AlertCircle className="h-4 w-4 shrink-0 text-[#9A6316]" />}
          {toast.tone === 'info' && <Info className="h-4 w-4 shrink-0 text-[#6258D9]" />}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-[#98A0AE] hover:bg-[#F3F4F6] hover:text-[#20242C]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
