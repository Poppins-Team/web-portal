import React from 'react';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import type { AuditEvent } from '../types';
import { etiquetaAccion, iconoAccion } from './acciones';

/** Línea de tiempo de la bitácora: la usan las pestañas Historial de una cuenta (M07) y de una empresa (M08). */
export const LineaBitacora: React.FC<{ eventos: AuditEvent[] }> = ({ eventos }) => (
  <ul className="tl">
    {eventos.map((e) => {
      const Icono = iconoAccion(e.action);
      return (
        <li key={e.id}>
          <span className="dotc">
            <Icono />
          </span>
          <div>
            <div className="t">{etiquetaAccion(e.action)}</div>
            <div className="s">
              {e.adminName} · {fechaHoraDeReserva(e.date)}
              {e.reason && (
                <>
                  {' '}
                  · <i>“{e.reason}”</i>
                </>
              )}
            </div>
            {(e.before || e.after) && (
              <div className="s">
                {e.before ? `Antes: ${e.before}` : ''}
                {e.before && e.after ? ' · ' : ''}
                {e.after ? `Después: ${e.after}` : ''}
              </div>
            )}
          </div>
        </li>
      );
    })}
  </ul>
);
