import React, { useState } from 'react';
import { CircleAlert, RotateCw, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, FormError } from '@/components/ui/ErrorState';
import { TarjetaTablaEsqueleto } from '@/components/ui/EsqueletoPagina';
import { Paginador } from '@/components/ui/Paginador';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import { getErrorMessage } from '@/lib/api';
import { dineroRD } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminFinanceRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { mensajeError } from '../components/Lista';
import { MOTIVO_MAX, MOTIVO_MIN } from '../gestion/motivo';
import { useListaServidor, useParamsUrl } from '../hooks';
import type { PendingRefundItem } from '../types';

/**
 * M10-P02 · «Reintentar el reembolso de {código}». El contrato (BE-017) exige el motivo (5 a 500 caracteres, queda en la bitácora) aunque el
 * diálogo del diseño no lo muestre: se agrega el campo con el mismo estilo del «Motivo del cambio» de M10-P04 (consulta para Randy).
 */
const DialogoReintentar: React.FC<{ reembolso: PendingRefundItem; alCerrar: () => void; alTerminar: () => void }> = ({ reembolso, alCerrar, alTerminar }) => {
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const id = React.useId();

  const confirmar = async () => {
    if (motivo.trim().length < MOTIVO_MIN) {
      setErrorMotivo(true);
      return;
    }
    setTrabajando(true);
    setError(null);
    try {
      await adminFinanceRepo.retryRefund(reembolso.id, motivo.trim());
      showToast('Reintentamos el reembolso.', 'success');
      alTerminar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo reintentar el reembolso.'));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<RotateCw />}
      variant="primary"
      title={`Reintentar el reembolso de ${reembolso.bookingCode}`}
      description={`${dineroRD(reembolso.amountRD)} · intento ${reembolso.attempts + 1}.${reembolso.lastError ? ` Último error: ${reembolso.lastError}` : ''}`}
      confirmLabel="Reintentar"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={() => !trabajando && alCerrar()}
    >
      <div className="field">
        <label htmlFor={id}>
          Motivo <span className="req">*</span>
        </label>
        <textarea
          id={id}
          className={cn('inp', errorMotivo && 'err')}
          rows={3}
          maxLength={MOTIVO_MAX}
          placeholder="Ej.: La pasarela ya resolvió el error temporal."
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value);
            setErrorMotivo(false);
          }}
        />
        {errorMotivo && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe el motivo: al menos {MOTIVO_MIN} caracteres.
          </div>
        )}
      </div>
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  );
};

/**
 * M10-V04 · Reembolsos pendientes (`/admin/pagos?tab=reembolsos`, `finance_operations`): `GET /admin/reembolsos/pendientes` y «Reintentar»
 * (M10-A04, `POST /admin/reembolsos/{id}/reintentar`, BE-017) con el diálogo P02.
 */
export const ReembolsosTab: React.FC<{ alCambiar: () => void }> = ({ alCambiar }) => {
  const url = useParamsUrl();
  const [reintentando, setReintentando] = useState<PendingRefundItem | null>(null);
  const lista = useListaServidor(() => adminFinanceRepo.listPendingRefunds({ pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }), `pend|${url.pagina}`);

  const columnas: ColumnaTabla<PendingRefundItem>[] = [
    { clave: 'reserva', titulo: 'Reserva', celda: (r) => <b className="mono">{r.bookingCode}</b> },
    { clave: 'monto', titulo: 'Monto', num: true, celda: (r) => dineroRD(r.amountRD) },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (r) => (r.status === 'fallido' ? <Badge tono="bad">Fallido</Badge> : <Badge tono="warn">Pendiente</Badge>),
    },
    { clave: 'intentos', titulo: 'Intentos', num: true, celda: (r) => r.attempts },
    { clave: 'error', titulo: 'Último error', envolver: true, celda: (r) => (r.lastError ? <span className="muted">{r.lastError}</span> : <span className="faint">—</span>) },
    { clave: 'creado', titulo: 'Creado', celda: (r) => fechaHoraDeReserva(r.createdAt) },
    {
      clave: 'accion',
      titulo: '',
      num: true,
      sinEtiqueta: true,
      celda: (r) => (
        <button type="button" className="btn sm" onClick={() => setReintentando(r)}>
          <RotateCw className="i14" />
          Reintentar
        </button>
      ),
    },
  ];

  const items = lista.data?.items ?? [];

  return (
    <>
      <Tarjeta titulo="Reembolsos pendientes" icono={<Undo2 />} plana>
        {lista.loading && !lista.data ? (
          <TarjetaTablaEsqueleto filas={4} />
        ) : lista.error || !lista.data ? (
          <ErrorState message={mensajeError(lista.error, 'No se pudieron cargar los reembolsos pendientes.')} onRetry={() => void lista.recargar()} />
        ) : items.length === 0 ? (
          <EmptyState title="No hay reembolsos pendientes en cola" description="Cuando la pasarela no pueda procesar uno, aparecerá aquí." />
        ) : (
          <>
            <Tabla columnas={columnas} filas={items} idFila={(r) => r.id} />
            {lista.data.total > lista.data.limit && (
              <Paginador pagina={lista.data.page} limite={lista.data.limit} total={lista.data.total} unidad="reembolsos" onCambiar={url.setPagina} />
            )}
          </>
        )}
      </Tarjeta>
      {reintentando && (
        <DialogoReintentar
          reembolso={reintentando}
          alCerrar={() => setReintentando(null)}
          alTerminar={() => {
            setReintentando(null);
            void lista.recargar();
            alCambiar();
          }}
        />
      )}
    </>
  );
};
