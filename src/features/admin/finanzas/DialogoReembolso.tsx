import React, { useState } from 'react';
import { CircleAlert, Undo2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { dineroRD } from '@/utils/formato';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { adminFinanceRepo } from '../services';
import { MOTIVO_MIN } from '../gestion/motivo';
import type { AdminPayment } from '../types';

/** M08-P09 y M10-P01 · «Reembolsar {código}»: monto en RD$ (hasta lo que queda sin reembolsar) y motivo; `finance_operations`. */
export const DialogoReembolso: React.FC<{ pago: AdminPayment; alCerrar: () => void; alTerminar: () => void }> = ({ pago, alCerrar, alTerminar }) => {
  const maximo = Math.max(0, Math.round((pago.chargedRD - pago.refundedRD) * 100) / 100);
  const [monto, setMonto] = useState(String(maximo));
  const [motivo, setMotivo] = useState('');
  const [errorMonto, setErrorMonto] = useState(false);
  const [errorMotivo, setErrorMotivo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  const confirmar = async () => {
    const valor = Number(monto);
    const montoMalo = !(valor > 0 && valor <= maximo);
    const motivoMalo = motivo.trim().length < MOTIVO_MIN;
    setErrorMonto(montoMalo);
    setErrorMotivo(motivoMalo);
    if (montoMalo || motivoMalo) return;
    setTrabajando(true);
    setError(null);
    try {
      await adminFinanceRepo.refundPayment(pago.id, { montoRD: valor, motivo: motivo.trim() });
      showToast(`Enviamos el reembolso de ${dineroRD(valor)} a la pasarela.`, 'warning');
      alTerminar();
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo procesar el reembolso.'));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen
      icon={<Undo2 />}
      variant="danger"
      title={`Reembolsar ${pago.bookingCode}`}
      description={`Pago aprobado por ${dineroRD(pago.chargedRD)}. La comisión y el neto se recalculan sobre lo que quede retenido.`}
      confirmLabel="Confirmar reembolso"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={() => !trabajando && alCerrar()}
    >
      <div className="field">
        <label htmlFor="rf-monto">
          Monto a reembolsar en RD$ <span className="req">*</span>
        </label>
        <input
          id="rf-monto"
          className={cn('inp', errorMonto && 'err')}
          type="number"
          min={1}
          max={maximo}
          step="0.01"
          value={monto}
          onChange={(e) => {
            setMonto(e.target.value);
            setErrorMonto(false);
          }}
        />
        {errorMonto && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe un monto entre 1 y {dineroRD(maximo)}.
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor="rf-motivo">
          Motivo del reembolso <span className="req">*</span>
        </label>
        <textarea
          id="rf-motivo"
          className={cn('inp', errorMotivo && 'err')}
          maxLength={500}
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
