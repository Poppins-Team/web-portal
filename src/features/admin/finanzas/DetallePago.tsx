import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { dineroRD } from '@/utils/formato';
import { formatDateTime } from '@/utils/format';
import { adminFinanceRepo } from '../services';
import type { AdminPayment, AdminPaymentDetail } from '../types';
import { mensajeError } from '../components/Lista';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { useParamsUrl } from '../hooks';
import { ESTADO_PAGO } from './comun';

/**
 * Detalle del pago en el panel lateral (`?id=`, D-1): estado, montos, intentos en la pasarela y bitácora. El diseño de M10 no lo trae, pero ya
 * existía y se conserva (consulta para Randy). «Reembolsar» solo con `finance_operations`.
 */
export const DetallePago: React.FC<{ puedeReembolsar: boolean; alReembolsar: (pago: AdminPayment) => void; version: number }> = ({
  puedeReembolsar,
  alReembolsar,
  version,
}) => {
  const url = useParamsUrl();
  const navigate = useNavigate();
  const [detalle, setDetalle] = useState<AdminPaymentDetail | null>(null);
  const [error, setError] = useState<unknown>(null);

  const cargar = useCallback(async (id: string) => {
    setDetalle(null);
    setError(null);
    if (!id) return;
    try {
      setDetalle(await adminFinanceRepo.getPayment(id));
    } catch (err) {
      setError(err);
    }
  }, []);
  useEffect(() => {
    void cargar(url.abierto);
  }, [url.abierto, version, cargar]);

  return (
    <PanelDetalle
      abierto={Boolean(url.abierto)}
      onCerrar={url.cerrar}
      titulo={detalle ? `Pago de ${detalle.bookingCode}` : 'Pago'}
      descripcion="Detalle del pago"
    >
      {error ? (
        <ErrorState message={mensajeError(error, 'No se pudo cargar el pago.')} onRetry={() => cargar(url.abierto)} />
      ) : !detalle || detalle.id !== url.abierto ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <>
          <div style={{ fontSize: 12.5, lineHeight: 1.8 }}>
            <div>
              {ESTADO_PAGO[detalle.status][0]} · {detalle.settlement === 'liquidada' ? 'Liquidada' : 'Por liquidar'}
              {detalle.settledAt ? ` el ${formatDateTime(detalle.settledAt)}` : ''}
            </div>
            <div>
              {detalle.companyName} · Reserva {detalle.bookingCode} ({detalle.bookingStatus}) · {detalle.method}
            </div>
            <div>
              Cobrado <b>{dineroRD(detalle.chargedRD)}</b> · Comisión {dineroRD(detalle.commissionRD)} · Neto {dineroRD(detalle.netRD)} · Reembolsado{' '}
              {dineroRD(detalle.refundedRD)}
            </div>
            {detalle.reference && <div className="muted">Referencia: {detalle.reference}</div>}
          </div>
          {detalle.attempts.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Intentos en la pasarela</div>
              {detalle.attempts.map((a, i) => (
                <div key={i} className="muted" style={{ fontSize: 12 }}>
                  {formatDateTime(a.date)} · {a.result}
                  {a.reason ? ` · ${a.reason}` : ''}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn sm" onClick={() => navigate(`/admin/reservas/${detalle.bookingId}`)}>
              Ver la reserva
            </button>
            <button type="button" className="btn sm" onClick={() => url.set({ idEmpresa: detalle.companyId, id: undefined })}>
              Pagos de esta empresa
            </button>
          </div>
          <EspacioAcciones>
            {puedeReembolsar && detalle.status === 'aprobado' && (
              <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => alReembolsar(detalle)}>
                Reembolsar
              </button>
            )}
          </EspacioAcciones>
          <HistorialBitacora entidad="pago" idEntidad={detalle.id} />
        </>
      )}
    </PanelDetalle>
  );
};
