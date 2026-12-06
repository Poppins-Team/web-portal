import React from 'react';
import { ApiError, getErrorMessage } from '@/lib/api';
import { ErrorState } from './ErrorState';

interface ErrorDetalleProps {
  error: unknown;
  /** Qué se buscaba: "Reserva", "Ticket"… (para el título del 404). */
  entidad: string;
  onRetry: () => void;
  onBack?: () => void;
  backLabel?: string;
}

/**
 * WEB-019: un error de la API en una pantalla de detalle se muestra tal cual (nunca se disfraza de
 * "no encontrada"): 404 → "No encontrada", 403 → "Acceso denegado", otros → error con "Reintentar".
 */
export const ErrorDetalle: React.FC<ErrorDetalleProps> = ({ error, entidad, onRetry, onBack, backLabel }) => {
  const status = error instanceof ApiError ? error.status : undefined;
  const volver = onBack && (
    <button className="tbtn pri" onClick={onBack} style={{ marginTop: 8 }}>
      {backLabel ?? 'Volver'}
    </button>
  );

  if (status === 404) {
    return (
      <div className="proto-pane">
        <div className="proto-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--wine)', fontWeight: 700, marginBottom: 8 }}>
            {entidad} no encontrada
          </h2>
          <p className="proto-muted">No encontramos lo que buscas o ya no está disponible.</p>
          {volver}
        </div>
      </div>
    );
  }
  if (status === 403) {
    return (
      <div className="proto-pane">
        <div className="proto-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--wine)', fontWeight: 700, marginBottom: 8 }}>
            Acceso denegado
          </h2>
          <p className="proto-muted">{getErrorMessage(error, 'No tienes permiso para ver esto.')}</p>
          {volver}
        </div>
      </div>
    );
  }
  return (
    <div className="proto-pane">
      <ErrorState message={getErrorMessage(error)} onRetry={onRetry} />
      {volver}
    </div>
  );
};

export default ErrorDetalle;
