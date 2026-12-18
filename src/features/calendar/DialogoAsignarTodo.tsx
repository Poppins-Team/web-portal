import React, { useState } from 'react';
import { WandSparkles } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { bookingRepository } from '@/repositories';
import { getErrorMessage } from '@/lib/api';
import type { AgendaBooking } from '@/types';
import { enTandas } from '@/utils/enTandas';
import { showToast } from '@/utils/toast';

interface DialogoAsignarTodoProps {
  /** Las reservas confirmadas sin personal del periodo que se ve. */
  reservas: AgendaBooking[];
  onClose: () => void;
  /** Después de asignar: recargar la agenda. */
  onCambio: () => void | Promise<void>;
}

/** `mensaje` vacío: no había nadie sugerido (no es un error, la reserva queda como estaba). */
type Resultado = { ok: true } | { ok: false; mensaje: string };

/**
 * M04-P02 · «Asignar todo»: a cada reserva sin personal le pone la primera persona sugerida de su detalle
 * (`GET /empresa/reservas/{id}` y `POST /empresa/reservas/{id}/asignar`), una por una. Las que no tienen a nadie
 * disponible quedan como están.
 */
export const DialogoAsignarTodo: React.FC<DialogoAsignarTodoProps> = ({ reservas, onClose, onCambio }) => {
  const [asignando, setAsignando] = useState(false);
  const n = reservas.length;

  const asignar = async () => {
    setAsignando(true);
    const resultados = await enTandas<Resultado>(
      reservas.map((r) => async () => {
        let idPersonal: string | undefined;
        try {
          idPersonal = (await bookingRepository.getById(r.id)).suggestedStaff[0]?.id;
        } catch (err) {
          return { ok: false, mensaje: getErrorMessage(err, 'No se pudo consultar la reserva.') };
        }
        if (!idPersonal) return { ok: false, mensaje: '' };
        try {
          await bookingRepository.assignStaff(r.id, idPersonal);
          return { ok: true };
        } catch (err) {
          return { ok: false, mensaje: getErrorMessage(err, 'No se pudo asignar la reserva.') };
        }
      }),
      1
    );
    const asignadas = resultados.filter((r) => r.ok).length;
    const conError = resultados.flatMap((r) => (!r.ok && r.mensaje ? [r.mensaje] : []));

    await onCambio();
    setAsignando(false);
    onClose();

    if (asignadas) showToast(`Asignamos ${asignadas} ${asignadas === 1 ? 'reserva' : 'reservas'}.`, 'success');
    else if (!conError.length) showToast('No hay nadie disponible para esas reservas.', 'warning');
    if (conError.length) {
      showToast(
        `No se pudo asignar ${conError.length === 1 ? 'una reserva' : `${conError.length} reservas`}.`,
        'error',
        [...new Set(conError)].join(' ')
      );
    }
  };

  return (
    <ConfirmDialog
      isOpen
      title="Asignar todo"
      description={`Se asigna la primera persona sugerida a cada una de las ${n} reservas sin personal, una por una. Las que no tengan a nadie disponible quedan como están.`}
      confirmLabel="Asignar"
      icon={<WandSparkles />}
      isLoading={asignando}
      onConfirm={() => void asignar()}
      onCancel={onClose}
    />
  );
};
