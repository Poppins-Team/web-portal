import React from 'react';
import { useUIStore, ToastItem } from '@/store/uiStore';
import { CircleCheck, CircleAlert, TriangleAlert } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="toasts" role="region" aria-label="Notificaciones">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastItem }> = ({ toast }) => {
  const icons = {
    success: <CircleCheck />,
    error: <CircleAlert />,
    warning: <TriangleAlert />,
    info: <CircleCheck />,
  };

  const className = toast.type === 'success' || toast.type === 'info'
    ? 'toast'
    : toast.type === 'error'
      ? 'toast err'
      : 'toast warn';

  return (
    <div className={className}>
      {icons[toast.type]}
      <span>{toast.title}{toast.description ? ` ${toast.description}` : ''}</span>
    </div>
  );
};