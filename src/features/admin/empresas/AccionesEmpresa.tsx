import React, { useCallback, useId, useState } from 'react';
import { BadgeCheck, CircleAlert, CircleX, Pause, Play } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormError } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { reservasDelConflicto, type ReservaAsignada } from '@/features/staff/conflictos';
import { showToast } from '@/utils/toast';
import { cn } from '@/utils/cn';
import { adminCompanyRepo } from '../services';
import { ReservasEnConflicto } from '../components/ReservasEnConflicto';
import { MOTIVO_MIN } from '../gestion/motivo';

type Empresa = { id: string; name: string };
type Accion = 'certificar' | 'rechazar' | 'suspender' | 'reactivar';

/** Mínimo de las observaciones al rechazar (el prototipo pide 10; el contrato admite de 3 a 1000). */
const OBSERVACIONES_MIN = 10;

/**
 * M08-P02, P10 y P11 (y el diálogo de reactivar) · Certificar, rechazar, suspender y reactivar una empresa, con los diálogos del fragmento.
 * Certificar y reactivar no llevan motivo (el contrato no lo acepta); rechazar lleva observaciones (10 a 1000) y suspender, motivo (5 a 500). Si la
 * empresa tiene reservas activas, el 409 `company_has_active_bookings` (DEC-04) las lista en el mismo diálogo y pide la política (mantener o
 * cancelar y reembolsar). `alTerminar` recibe lo que se hizo para que el perfil vuelva a pedir sus datos.
 */
export function useAccionesEmpresa(alTerminar: (hecho: Accion) => void) {
  const idObservaciones = useId();
  const idMotivo = useId();
  const [pendiente, setPendiente] = useState<{ empresa: Empresa; accion: Accion } | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [textoInvalido, setTextoInvalido] = useState(false);
  const [reservas, setReservas] = useState<ReservaAsignada[] | null>(null);
  const [politica, setPolitica] = useState<'' | 'mantener' | 'cancelar'>('');
  const [politicaInvalida, setPoliticaInvalida] = useState(false);

  const abrir = useCallback((accion: Accion) => (empresa: Empresa) => {
    setPendiente({ empresa, accion });
    setError(null);
    setTexto('');
    setTextoInvalido(false);
    setReservas(null);
    setPolitica('');
    setPoliticaInvalida(false);
  }, []);
  const cerrar = () => {
    if (!trabajando) setPendiente(null);
  };

  const confirmar = async () => {
    if (!pendiente) return;
    const { empresa, accion } = pendiente;
    setError(null);
    if (accion === 'rechazar' && texto.trim().length < OBSERVACIONES_MIN) {
      setTextoInvalido(true);
      return;
    }
    if (accion === 'suspender') {
      if (texto.trim().length < MOTIVO_MIN) {
        setTextoInvalido(true);
        return;
      }
      if (reservas && reservas.length > 0 && !politica) {
        setPoliticaInvalida(true);
        return;
      }
    }
    setTrabajando(true);
    try {
      if (accion === 'certificar') {
        await adminCompanyRepo.certify(empresa.id);
        showToast(`${empresa.name} certificada.`, 'success');
      } else if (accion === 'rechazar') {
        await adminCompanyRepo.reject(empresa.id, texto);
        showToast(`Observaciones enviadas. ${empresa.name} permanece pendiente.`, 'warning');
      } else if (accion === 'suspender') {
        await adminCompanyRepo.suspend(empresa.id, texto, politica || undefined);
        showToast(
          politica === 'cancelar'
            ? `${empresa.name} suspendida. Sus reservas confirmadas se cancelaron y se reembolsan.`
            : politica === 'mantener'
              ? `${empresa.name} suspendida. Sus reservas activas se mantienen.`
              : `${empresa.name} suspendida.`,
          'warning'
        );
      } else {
        await adminCompanyRepo.reactivate(empresa.id);
        showToast(`${empresa.name} reactivada.`, 'success');
      }
      setPendiente(null);
      alTerminar(accion);
    } catch (err) {
      const vivas = accion === 'suspender' ? reservasDelConflicto(err, 'company_has_active_bookings') : null;
      if (vivas) {
        setReservas(vivas);
        setPolitica('');
        setPoliticaInvalida(false);
      } else {
        setError(getErrorMessage(err, 'No se pudo completar la acción.'));
      }
    } finally {
      setTrabajando(false);
    }
  };

  const nombre = pendiente?.empresa.name ?? '';
  const accion = pendiente?.accion;
  const hayVivas = Boolean(reservas && reservas.length > 0);

  const dialogo = !pendiente ? null : accion === 'certificar' ? (
    <ConfirmDialog
      isOpen
      icon={<BadgeCheck />}
      title={`Certificar ${nombre}`}
      description="La empresa podrá recibir reservas en sus zonas. Revisa antes la póliza, el representante legal y el RNC."
      confirmLabel="Certificar empresa"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={cerrar}
    >
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  ) : accion === 'rechazar' ? (
    <ConfirmDialog
      isOpen
      icon={<CircleX />}
      variant="danger"
      title={`Rechazar documentos de ${nombre}`}
      description="La empresa permanece pendiente y recibe tus observaciones para corregir."
      confirmLabel="Enviar observaciones"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={cerrar}
    >
      <div className="field">
        <label htmlFor={idObservaciones}>
          Observaciones <span className="req">*</span>
        </label>
        <textarea
          id={idObservaciones}
          className={cn('inp', textoInvalido && 'err')}
          maxLength={1000}
          placeholder="Ej.: La póliza está vencida; sube la vigente."
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setTextoInvalido(false);
          }}
        />
        {textoInvalido && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe las observaciones: al menos {OBSERVACIONES_MIN} caracteres.
          </div>
        )}
      </div>
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  ) : accion === 'suspender' ? (
    <ConfirmDialog
      isOpen
      icon={<Pause />}
      variant="danger"
      title={`Suspender ${nombre}`}
      description={
        hayVivas
          ? `Tiene ${reservas?.length} ${reservas?.length === 1 ? 'reserva activa' : 'reservas activas'}. Decide qué pasa con ellas; la suspensión no se aplica hasta confirmar.`
          : 'No recibirá reservas nuevas hasta que la reactives.'
      }
      confirmLabel="Suspender empresa"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={cerrar}
    >
      <div className="field">
        <label htmlFor={idMotivo}>
          Motivo <span className="req">*</span>
        </label>
        <textarea
          id={idMotivo}
          className={cn('inp', textoInvalido && 'err')}
          maxLength={500}
          placeholder="Ej.: Póliza vencida desde el 12 de diciembre."
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setTextoInvalido(false);
          }}
        />
        {textoInvalido && (
          <div className="ferr" role="alert">
            <CircleAlert className="i14" />
            Escribe el motivo: al menos {MOTIVO_MIN} caracteres.
          </div>
        )}
      </div>
      {hayVivas && reservas && (
        <>
          <ReservasEnConflicto reservas={reservas} titulo={reservas.length === 1 ? 'Reserva activa:' : 'Reservas activas:'} />
          <div className="field">
            <span className="lb">¿Qué pasa con estas reservas?</span>
            <label className="ck">
              <input type="radio" name="pol" value="mantener" checked={politica === 'mantener'} onChange={() => { setPolitica('mantener'); setPoliticaInvalida(false); }} />
              <span>
                <span className="t">Mantener</span>
                <br />
                <span className="s">La empresa atiende las reservas ya hechas, pero no recibe nuevas.</span>
              </span>
            </label>
            <label className="ck">
              <input type="radio" name="pol" value="cancelar" checked={politica === 'cancelar'} onChange={() => { setPolitica('cancelar'); setPoliticaInvalida(false); }} />
              <span>
                <span className="t">Cancelarlas y reembolsar</span>
                <br />
                <span className="s">Se cancelan las confirmadas y el hogar recibe su reembolso.</span>
              </span>
            </label>
            {politicaInvalida && (
              <div className="ferr" role="alert">
                <CircleAlert className="i14" />
                Elige qué pasa con las reservas activas.
              </div>
            )}
          </div>
        </>
      )}
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  ) : (
    <ConfirmDialog
      isOpen
      icon={<Play />}
      title={`Reactivar ${nombre}`}
      description="Vuelve a recibir reservas en sus zonas."
      confirmLabel="Reactivar empresa"
      isLoading={trabajando}
      onConfirm={() => void confirmar()}
      onCancel={cerrar}
    >
      <FormError message={error ?? undefined} />
    </ConfirmDialog>
  );

  return {
    certificar: abrir('certificar'),
    rechazar: abrir('rechazar'),
    suspender: abrir('suspender'),
    reactivar: abrir('reactivar'),
    dialogos: dialogo,
  };
}
