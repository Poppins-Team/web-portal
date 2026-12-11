import React, { useState } from 'react';
import { adminTicketRepo } from '../services';
import type { SupportTicketDetail, TicketKind, TicketPriority } from '../types';
import { estiloCampo } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { PRIORIDADES, textoSla, tiposDeTicket, useHorasSla } from './comun';
import { TICKET_PRIORITY_LABELS, TICKET_TYPE_LABELS } from '@/utils/metrics';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

interface Props {
  ticket: SupportTicketDetail;
  onCambio: (ticket: SupportTicketDetail) => void;
}

/**
 * Acciones de G7 en el detalle del ticket, con `support_operations` (Y7): "Reabrir" un ticket resuelto y "Cambiar tipo o
 * prioridad" de uno que no está resuelto. Las dos piden motivo y dicen qué pasa con el SLA.
 */
export const AccionesTicket: React.FC<Props> = ({ ticket, onCambio }) => {
  const horas = useHorasSla();
  const [tipo, setTipo] = useState<TicketKind>(ticket.type);
  const [prioridad, setPrioridad] = useState<TicketPriority>(ticket.priority);

  if (ticket.status === 'resuelto') {
    return (
      <AccionAdministrativa
        capacidad="support_operations"
        etiqueta="Reabrir"
        titulo={`Reabrir el ticket ${ticket.code}`}
        consecuencias={[
          ticket.assignedAdminId
            ? 'El ticket vuelve a "En proceso", porque ya tiene un administrador asignado.'
            : 'El ticket vuelve a "Abierto".',
          'Se borra la resolución; la bitácora guarda la anterior.',
          'El SLA no cambia y no se le envía aviso a nadie.',
        ]}
        ejecutar={(motivo) => adminTicketRepo.reopen(ticket.id, motivo)}
        exito={`Ticket ${ticket.code} reabierto.`}
        onHecho={(t) => onCambio(t as SupportTicketDetail)}
      />
    );
  }

  const cambiaTipo = tipo !== ticket.type;
  const cambiaPrioridad = prioridad !== ticket.priority;
  const consecuencias = [
    cambiaTipo ? `El tipo pasa de "${TICKET_TYPE_LABELS[ticket.type]}" a "${TICKET_TYPE_LABELS[tipo]}".` : 'El tipo no cambia.',
    cambiaPrioridad
      ? `La prioridad pasa de ${TICKET_PRIORITY_LABELS[ticket.priority].toLowerCase()} a ${TICKET_PRIORITY_LABELS[prioridad].toLowerCase()}.`
      : 'La prioridad no cambia.',
    textoSla(horas, prioridad, 'desde que se abrió el ticket'),
    'Si el vencimiento cambia, el aviso de SLA por vencer se puede enviar otra vez.',
  ];

  return (
    <AccionAdministrativa
      capacidad="support_operations"
      etiqueta="Cambiar tipo o prioridad"
      titulo={`Cambiar el ticket ${ticket.code}`}
      confirmar="Guardar el cambio"
      consecuencias={consecuencias}
      onAbrir={() => {
        setTipo(ticket.type);
        setPrioridad(ticket.priority);
      }}
      validar={() => (cambiaTipo || cambiaPrioridad ? null : 'Cambia el tipo o la prioridad antes de guardar.')}
      ejecutar={(motivo) =>
        adminTicketRepo.reclassify(ticket.id, { type: cambiaTipo ? tipo : undefined, priority: cambiaPrioridad ? prioridad : undefined }, motivo)
      }
      exito={`Ticket ${ticket.code} actualizado.`}
      onHecho={(t) => onCambio(t as SupportTicketDetail)}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <label style={etiqueta}>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TicketKind)} style={estiloCampo}>
            {tiposDeTicket(ticket.openedBy).map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label style={etiqueta}>
          Prioridad
          <select value={prioridad} onChange={(e) => setPrioridad(e.target.value as TicketPriority)} style={estiloCampo}>
            {PRIORIDADES.map((p) => (
              <option key={p} value={p}>
                {TICKET_PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </AccionAdministrativa>
  );
};
