import React, { useEffect, useState } from 'react';
import type { CupoLista } from '@/repositories';
import { formatDateShort } from '@/utils/format';
import { fechaSD, horaSD } from '@/utils/dates';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { adminBookingRepo } from '../services';
import { estiloCampo, mensajeError } from '../components/Lista';
import type { AdminBookingDetail, SupportTicketDetail } from '../types';
import { AVISO_PERSONAL_RETIRADO, cuposDeEmpresa, etiquetaCupo } from './comun';

/**
 * "Reprogramar" (ORDEN-ALAN-WEB-5 Y6, BACKEND-3 G6, D-3). Sale solo desde un ticket del hogar o de la empresa que esté
 * ligado a la reserva, nunca desde la lista de reservas. El cupo nuevo es de la misma empresa y el precio no cambia. Si
 * hay personal asignado, el diálogo avisa que puede perder la asignación; si la API responde `personalRetirado: true`,
 * el ticket lo dice y la reserva queda confirmada sin personal.
 */
export const ReprogramarReserva: React.FC<{ ticket: SupportTicketDetail; idReserva: string }> = ({ ticket, idReserva }) => {
  const [reserva, setReserva] = useState<AdminBookingDetail | null>(null);
  const [cupos, setCupos] = useState<CupoLista[] | null>(null);
  const [errorCupos, setErrorCupos] = useState<string | null>(null);
  const [idCupo, setIdCupo] = useState('');
  const [retirado, setRetirado] = useState<string | null>(null);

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

  if (!reserva) return null;
  const reprogramable = reserva.status === 'agendada' || reserva.status === 'confirmada';

  const cargarCupos = () => {
    setIdCupo('');
    setCupos(null);
    setErrorCupos(null);
    cuposDeEmpresa(reserva.companyId)
      .then(setCupos)
      .catch((err) => setErrorCupos(mensajeError(err, 'No se pudieron cargar los cupos de la empresa.')));
  };

  const consecuencias = [
    `La reserva ${reserva.code} pasa al cupo nuevo de ${reserva.companyName}; el precio no cambia.`,
    'Se avisa al hogar, a la empresa y al personal.',
  ];
  if (reserva.staff) {
    consecuencias.push(
      `Si ${reserva.staff.name} no puede en el horario nuevo, pierde la asignación y la reserva queda confirmada sin personal hasta que se asigne a otra persona.`
    );
  }

  return (
    <>
      {retirado && (
        <div role="alert" style={{ fontSize: 12, color: '#7a4b00', background: '#fff8ec', borderRadius: 10, padding: '8px 10px' }}>
          {retirado}
        </div>
      )}
      {reprogramable && (
        <AccionAdministrativa
          capacidad="manage_bookings"
          etiqueta={`Reprogramar la reserva ${reserva.code}`}
          titulo="Reprogramar la reserva"
          confirmar="Reprogramar"
          consecuencias={consecuencias}
          onAbrir={cargarCupos}
          validar={() => (idCupo ? null : 'Escoge el cupo nuevo.')}
          ejecutar={(motivo) => adminBookingRepo.reschedule(reserva.id, idCupo, ticket.id, motivo)}
          exito="Reprogramamos la reserva."
          onHecho={(r) => {
            const res = r as { booking: AdminBookingDetail; staffRemoved: boolean };
            setRetirado(res.staffRemoved ? AVISO_PERSONAL_RETIRADO(reserva.staff?.name ?? 'La persona asignada') : null);
            setReserva(res.booking);
          }}
        >
          <div className="proto-muted" style={{ fontSize: 12 }}>
            Hoy: {formatDateShort(fechaSD(reserva.dateTime))} {horaSD(reserva.dateTime)} · {reserva.staff ? `con ${reserva.staff.name}` : 'sin personal'}
          </div>
          {errorCupos ? (
            <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
              {errorCupos}
            </p>
          ) : (
            <label style={{ fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 }}>
              Cupo nuevo
              <select value={idCupo} onChange={(e) => setIdCupo(e.target.value)} style={estiloCampo} disabled={cupos === null}>
                <option value="">{cupos === null ? 'Cargando…' : cupos.length === 0 ? 'La empresa no tiene cupos en los próximos días' : 'Escoge un cupo…'}</option>
                {(cupos ?? []).map((c) => (
                  <option key={c.id} value={c.id} disabled={c.free === 0}>
                    {etiquetaCupo(c)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </AccionAdministrativa>
      )}
    </>
  );
};
