import React from 'react';
import type { ReservaAsignada } from '@/features/staff/conflictos';
import { STATUS_LABELS } from '@/utils/metrics';
import { formatDateTime } from '@/utils/format';
import type { BookingStatus } from '@/types';

/** Lista de las reservas vivas que devolvió un 409 (`detalles.reservas`): código, estado y fecha. */
export const ReservasEnConflicto: React.FC<{ reservas: ReservaAsignada[]; titulo: string }> = ({ reservas, titulo }) => (
  <div role="alert" data-testid="reservas-en-conflicto" style={{ marginTop: 10, fontSize: 12.5 }}>
    <strong>{titulo}</strong>
    {reservas.length > 0 && (
      <ul style={{ margin: '6px 0', paddingLeft: 18, maxHeight: 180, overflowY: 'auto' }}>
        {reservas.map((r) => (
          <li key={r.codigo}>
            {r.codigo} · {STATUS_LABELS[r.estado as BookingStatus] ?? r.estado} · {formatDateTime(r.fecha)}
          </li>
        ))}
      </ul>
    )}
  </div>
);

