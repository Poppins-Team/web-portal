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

/** Cómo terminó cada reserva: asignada, o sin asignar con el motivo. */
type Resultado = { ok: true } | { ok: false; motivo: string };

const SIN_NADIE = 'no hay nadie disponible';

/**
 * M04-P02 · «Asignar todo»: a cada reserva sin personal le pone la primera persona sugerida de su detalle
 * (`GET /empresa/reservas/{id}` y `POST /empresa/reservas/{id}/asignar`).
 *
 * Va estrictamente de una en una y la sugerencia se pide justo antes de asignar esa reserva (no todas al inicio):
 * así, si dos reservas coinciden en horario, la segunda ya no sugiere a quien acaba de quedar ocupado.
 * Si una falla (por ejemplo un 409), se sigue con las demás y el aviso final dice cuántas se asignaron y cuáles
 * quedaron sin asignar, con su motivo.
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
          return { ok: false, motivo: getErrorMessage(err, 'No se pudo consultar la reserva.') };
        }
        if (!idPersonal) return { ok: false, motivo: SIN_NADIE };
        try {
          await bookingRepository.assignStaff(r.id, idPersonal);
          return { ok: true };
        } catch (err) {
          return { ok: false, motivo: getErrorMessage(err, 'No se pudo asignar la reserva.') };
        }
      }),
      1
    );
    const asignadas = resultados.filter((r) => r.ok).length;
    const pendientes = reservas.flatMap((r, i) => {
      const res = resultados[i];
      return res.ok ? [] : [{ codigo: r.code, motivo: res.motivo }];
    });

    await onCambio();
    setAsignando(false);
    onClose();

    if (!pendientes.length) {
      showToast(`Asignamos ${asignadas === 1 ? 'la reserva' : `las ${asignadas} reservas`}.`, 'success');
      return;
    }
    const huboFallos = pendientes.some((p) => p.motivo !== SIN_NADIE);
    showToast(
      `Asignamos ${asignadas} de ${n} ${n === 1 ? 'reserva' : 'reservas'}.`,
      asignadas === 0 && huboFallos ? 'error' : 'warning',
      `Sin asignar: ${pendientes.map((p) => `${p.codigo} (${p.motivo.replace(/[.\s]+$/, '')})`).join(', ')}.`
    );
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
