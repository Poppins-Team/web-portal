import React from 'react';
import { useUIStore, ToastItem } from '@/store/uiStore';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { cn } from '@/utils/cn';


export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notificaciones"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastItem; onDismiss: () => void }> = ({ toast, onDismiss }) => {
  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />,
    error: <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-[#FF7F51] flex-shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />,
  };

  const borderStyles = {
    success: 'border-l-4 border-l-emerald-500',
    error: 'border-l-4 border-l-red-500',
    warning: 'border-l-4 border-l-[#FF7F51]',
    info: 'border-l-4 border-l-blue-500',
  };

  return (
    <div
      className={cn(
        'pointer-events-auto bg-white rounded-xl shadow-elevated border border-[#EBDCDC] p-3.5 flex items-start gap-3 transition-all animate-in slide-in-from-bottom-2',
        borderStyles[toast.type]
      )}
    >
      <div className="mt-0.5">{icons[toast.type]}</div>
      <div className="flex-1 text-left">
        <h5 className="text-xs font-semibold text-gray-900">{toast.title}</h5>
        {toast.description && (
          <p className="text-[11px] text-gray-600 mt-0.5 leading-normal">{toast.description}</p>
        )}
      </div>
      <button
        onClick={onDismiss}
        aria-label="Cerrar notificación"
        className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
