import React from 'react';
import { cn } from '@/utils/cn';
import { CheckCircle2, Clock, Truck, PlayCircle, XCircle, AlertCircle, ShieldCheck } from 'lucide-react';
import { BookingStatus, StaffVerificationStatus } from '@/types';

export type AnyStatus = BookingStatus | StaffVerificationStatus | 'Activo' | 'Inactivo';

interface StatusBadgeProps {
  status: AnyStatus;
  className?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className, size = 'md' }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'CONFIRMADA':
        return {
          label: 'CONFIRMADA',
          icon: <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-[#720026]/10 text-[#720026] border-[#720026]/20',
        };
      case 'EN_CAMINO':
        return {
          label: 'EN CAMINO',
          icon: <Truck className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-[#FF7F51]/15 text-[#D4592D] border-[#FF7F51]/30',
        };
      case 'EN_EJECUCION':
        return {
          label: 'EN EJECUCIÓN',
          icon: <PlayCircle className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-[#CE4257]/15 text-[#A0283C] border-[#CE4257]/30',
        };
      case 'COMPLETADA':
        return {
          label: 'COMPLETADA',
          icon: <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'CANCELADA':
        return {
          label: 'CANCELADA',
          icon: <XCircle className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-gray-100 text-gray-700 border-gray-200',
        };
      case 'VERIFICADO':
      case 'VERIFICADA':
        return {
          label: 'VERIFICADO',
          icon: <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold',
        };
      case 'PENDIENTE':
        return {
          label: 'PENDIENTE',
          icon: <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-[#FF9B54]/20 text-[#A65416] border-[#FF9B54]/40 font-semibold',
        };
      case 'SUSPENDIDO':
        return {
          label: 'SUSPENDIDO',
          icon: <XCircle className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-red-50 text-red-800 border-red-200',
        };
      case 'Activo':
        return {
          label: 'Activo',
          icon: <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'Inactivo':
        return {
          label: 'Inactivo',
          icon: <Clock className="w-3.5 h-3.5 flex-shrink-0" />,
          classes: 'bg-gray-100 text-gray-600 border-gray-200',
        };
      default:
        return {
          label: status,
          icon: null,
          classes: 'bg-gray-100 text-gray-700 border-gray-200',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium border rounded-full select-none tracking-wide',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        config.classes,
        className
      )}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};
