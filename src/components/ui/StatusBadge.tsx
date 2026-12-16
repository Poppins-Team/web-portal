import React from 'react';
import { Badge } from './Badge';
import { ESTADO_RESERVA, VERIFICACION, type TonoInsignia } from './estadosInsignia';
import type { BookingStatus, StaffVerificationStatus } from '@/types';

export type AnyStatus = BookingStatus | StaffVerificationStatus | 'Activo' | 'Inactivo';

interface StatusBadgeProps {
  status: AnyStatus;
  className?: string;
}

const ESTADOS: Record<string, readonly [string, TonoInsignia]> = {
  ...ESTADO_RESERVA,
  ...VERIFICACION,
  Activo: ['Activo', 'ok'],
  Inactivo: ['Inactivo', 'neu'],
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const [etiqueta, tono] = ESTADOS[status] ?? [status, 'neu'];
  return (
    <Badge tono={tono} className={className}>
      {etiqueta}
    </Badge>
  );
};
