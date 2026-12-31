import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) {
    return null;
  }

  const icon =
    toast.kind === 'success' ? (
      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#ffedd5]" />
    ) : toast.kind === 'warning' ? (
      <AlertTriangle className="w-4 h-4 shrink-0 text-[#ffedd5]" />
    ) : (
      <Info className="w-4 h-4 shrink-0 text-[#ffedd5]" />
    );

  const bgClass =
    toast.kind === 'warning'
      ? 'bg-[#9a3412] border-[#fdba74] outline-[#ea580c]'
      : 'bg-[#c2410c] border-[#fb923c] outline-[#ea580c]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-white border-2 outline-2 outline-offset-2 ${bgClass}`}
    >
      {icon}
      <span className="leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 p-1 rounded hover:bg-[#7c2d12] transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
