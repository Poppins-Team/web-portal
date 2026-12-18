import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pause, Play, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { reservasDelConflicto, type ReservaAsignada } from '@/features/staff/conflictos';
import { showToast } from '@/utils/toast';
import { adminUserRepo } from '../services';
import { usePuede } from '../capacidades';
import { ReservasEnConflicto } from '../components/ReservasEnConflicto';
import type { UserAccount } from '../types';

type Cuenta = Pick<UserAccount, 'id' | 'role' | 'name' | 'status'>;

type Pendiente = { cuenta: Cuenta; accion: 'suspender' | 'reactivar' | 'eliminar' };

/**
 * M07-P03 y M07-P05 · Suspender, reactivar y eliminar una cuenta, con los diálogos del fragmento. Es el mismo para la lista y
 * el perfil. Si la API responde 409 `staff_has_assignments` (DEC-05), se abre el diálogo que lista las reservas y ofrece forzar.
 * `alTerminar` recibe lo que se hizo para que la pantalla vuelva a pedir sus datos (o salga, si la cuenta ya no existe).
 */
export function useAccionesCuenta(alTerminar: (hecho: 'suspender' | 'reactivar' | 'eliminar') => void) {
  const puede = usePuede();
  const navigate = useNavigate();
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [forzar, setForzar] = useState<{ cuenta: Cuenta; accion: 'suspender' | 'eliminar'; reservas: ReservaAsignada[] } | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  const pedirSuspension = useCallback((cuenta: Cuenta) => setPendiente({ cuenta, accion: cuenta.status === 'suspendida' ? 'reactivar' : 'suspender' }), []);
  const pedirEliminar = useCallback((cuenta: Cuenta) => setPendiente({ cuenta, accion: 'eliminar' }), []);

  const confirmar = async () => {
    if (!pendiente) return;
    const { cuenta, accion } = pendiente;
    setTrabajando(true);
    try {
      if (accion === 'eliminar') {
        const resultado = await adminUserRepo.remove(cuenta.role, cuenta.id);
        showToast(resultado === 'anonimizado' ? 'La cuenta tenía historial: se anonimizaron sus datos personales.' : 'Cuenta eliminada correctamente.', 'success');
      } else if (accion === 'suspender') {
        await adminUserRepo.suspend(cuenta.role, cuenta.id);
        showToast(`Cuenta de ${cuenta.name} suspendida.`, 'warning');
      } else {
        await adminUserRepo.reactivate(cuenta.role, cuenta.id);
        showToast(`Cuenta de ${cuenta.name} reactivada.`, 'success');
      }
      setPendiente(null);
      alTerminar(accion);
    } catch (err) {
      const reservas = accion === 'reactivar' ? null : reservasDelConflicto(err);
      if (reservas && accion !== 'reactivar') {
        setForzar({ cuenta, accion, reservas });
        setPendiente(null);
      } else {
        showToast(getErrorMessage(err, accion === 'eliminar' ? 'No se pudo eliminar la cuenta.' : 'No se pudo cambiar el estado.'), 'error');
        setPendiente(null);
      }
    } finally {
      setTrabajando(false);
    }
  };

  /** Repite la acción con `forzar`: el servidor marca las reservas confirmadas del personal para revisión. */
  const forzarAccion = async () => {
    if (!forzar) return;
    const { cuenta, accion } = forzar;
    setTrabajando(true);
    try {
      if (accion === 'suspender') {
        await adminUserRepo.suspend(cuenta.role, cuenta.id, { forzar: true });
        showToast(`Cuenta de ${cuenta.name} suspendida. Sus reservas confirmadas quedaron marcadas para revisión.`, 'warning');
      } else {
        const resultado = await adminUserRepo.remove(cuenta.role, cuenta.id, { forzar: true });
        showToast(
          `${resultado === 'anonimizado' ? 'Se anonimizaron los datos de la cuenta' : 'Cuenta eliminada'}. Sus reservas confirmadas quedaron marcadas para revisión.`,
          'warning'
        );
      }
      setForzar(null);
      alTerminar(accion);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo completar la acción.'), 'error');
      setForzar(null);
    } finally {
      setTrabajando(false);
    }
  };

  const suspendida = pendiente?.accion === 'reactivar';
  const nombre = pendiente?.cuenta.name ?? '';
  const descripcionSuspension = suspendida
    ? 'Vuelve a poder entrar y usar Poppins.'
    : pendiente?.cuenta.role === 'personal'
      ? 'No podrá entrar a la app ni recibir reservas. Si tiene reservas confirmadas, podrás forzar la suspensión y quedarán marcadas para revisión.'
      : 'No podrá entrar a Poppins hasta que la reactives.';

  const dialogos = (
    <>
      {pendiente?.accion === 'eliminar' ? (
        <ConfirmDialog
          isOpen
          icon={<Trash2 />}
          variant="danger"
          title={`¿Eliminar la cuenta de ${nombre}?`}
          description="Esta acción es irreversible. Si la cuenta tiene historial, se anonimizan sus datos personales."
          confirmLabel="Sí, eliminar cuenta"
          isLoading={trabajando}
          onConfirm={() => void confirmar()}
          onCancel={() => setPendiente(null)}
        />
      ) : pendiente ? (
        <ConfirmDialog
          isOpen
          icon={suspendida ? <Play /> : <Pause />}
          variant={suspendida ? 'primary' : 'danger'}
          title={`${suspendida ? 'Reactivar' : 'Suspender'} la cuenta de ${nombre}`}
          description={descripcionSuspension}
          confirmLabel={suspendida ? 'Reactivar' : 'Suspender'}
          isLoading={trabajando}
          onConfirm={() => void confirmar()}
          onCancel={() => setPendiente(null)}
        />
      ) : null}
      <ConfirmDialog
        isOpen={forzar !== null}
        onCancel={() => setForzar(null)}
        onConfirm={() => void forzarAccion()}
        title={`${forzar?.cuenta.name ?? ''} tiene reservas asignadas`}
        description={`No se ${forzar?.accion === 'eliminar' ? 'eliminó' : 'suspendió'} la cuenta. Puedes pedir a la empresa que reasigne estas reservas o forzar la acción: sus reservas confirmadas quedan marcadas para revisión y la empresa debe reasignarlas.`}
        confirmLabel={forzar?.accion === 'eliminar' ? 'Forzar y eliminar' : 'Forzar y suspender'}
        cancelLabel="Volver"
        variant="danger"
        isLoading={trabajando}
      >
        {forzar && (
          <>
            <ReservasEnConflicto
              reservas={forzar.reservas}
              titulo={forzar.reservas.length === 1 ? '1 reserva asignada:' : `${forzar.reservas.length} reservas asignadas:`}
            />
            {puede('view_bookings') && (
              <button type="button" className="btn sm" onClick={() => navigate(`/admin/reservas?idPersonal=${forzar.cuenta.id}`)}>
                Ver sus reservas
              </button>
            )}
          </>
        )}
      </ConfirmDialog>
    </>
  );

  return { pedirSuspension, pedirEliminar, dialogos };
}
