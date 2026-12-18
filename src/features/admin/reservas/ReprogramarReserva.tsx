import React, { useEffect, useState } from 'react';
import { adminBookingRepo } from '../services';
import type { AdminBookingDetail, SupportTicketDetail } from '../types';
import { PanelReprogramar } from './PanelesReserva';

/**
 * «Reprogramar» desde un ticket del hogar o de la empresa ligado a la reserva (BACKEND-3 G6, D-3): abre el mismo panel
 * P05 del detalle de la reserva con el ticket ya escogido. Solo se ofrece si la reserva está agendada o confirmada.
 */
export const ReprogramarReserva: React.FC<{ ticket: SupportTicketDetail; idReserva: string }> = ({ ticket, idReserva }) => {
  const [reserva, setReserva] = useState<AdminBookingDetail | null>(null);
  const [abierto, setAbierto] = useState(false);

  const cargar = () =>
    adminBookingRepo
      .getById(idReserva)
      .then(setReserva)
      .catch(() => setReserva(null));

  useEffect(() => {
    let vigente = true;
    adminBookingRepo
      .getById(idReserva)
      .then((r) => vigente && setReserva(r))
      .catch(() => vigente && setReserva(null));
    return () => {
      vigente = false;
    };
  }, [idReserva]);

  if (!reserva || (reserva.status !== 'agendada' && reserva.status !== 'confirmada')) return null;

  return (
    <>
      <button type="button" className="tbtn" style={{ alignSelf: 'flex-start' }} aria-label={`Reprogramar la reserva ${reserva.code}`} onClick={() => setAbierto(true)}>
        Reprogramar
      </button>
      {abierto && (
        <PanelReprogramar
          reserva={reserva}
          ticketFijo={{ id: ticket.id, code: ticket.code }}
          onClose={() => setAbierto(false)}
          onHecho={() => {
            setAbierto(false);
            void cargar();
          }}
        />
      )}
    </>
  );
};
