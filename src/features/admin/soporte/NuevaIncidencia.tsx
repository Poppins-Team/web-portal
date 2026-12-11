import React, { useState } from 'react';
import { adminIncidentRepo } from '../services';
import type { AdminBookingDetail, IncidentType } from '../types';
import { estiloCampo } from '../components/Lista';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { admiteIncidencia, TIPO_INCIDENCIA } from './comun';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

/**
 * "Nueva incidencia" desde el detalle de una reserva (Y7, BACKEND-3 G7, `support_operations`). Se registra a nombre del
 * personal asignado, con sus mismas reglas: solo en camino o durante el servicio. La página solo lo muestra con
 * `support_operations` y cuando `admiteIncidencia`, para que el panel siga diciendo "solo permite consultar" si no hay nada.
 */
export const NuevaIncidencia: React.FC<{ reserva: AdminBookingDetail; onCambio: () => void }> = ({ reserva, onCambio }) => {
  const [tipo, setTipo] = useState<IncidentType | ''>('');
  const [descripcion, setDescripcion] = useState('');

  const personal = reserva.staff;
  if (!personal || !admiteIncidencia(reserva)) return null;

  return (
    <AccionAdministrativa
      capacidad="support_operations"
      etiqueta="Nueva incidencia"
      titulo={`Nueva incidencia en la reserva ${reserva.code}`}
      confirmar="Registrar la incidencia"
      consecuencias={[
        `Se registra a nombre de ${personal.name}, la persona asignada.`,
        'Le llega un aviso a la empresa, a operaciones y a soporte.',
        'La incidencia queda abierta en Soporte → Incidencias del personal.',
      ]}
      onAbrir={() => {
        setTipo('');
        setDescripcion('');
      }}
      validar={() =>
        !tipo
          ? 'Escoge el tipo de incidencia.'
          : descripcion.trim().length < 3
            ? 'Describe lo que pasó (al menos 3 caracteres).'
            : descripcion.trim().length > 1000
              ? 'La descripción no puede pasar de 1000 caracteres.'
              : null
      }
      ejecutar={(motivo) => adminIncidentRepo.create(reserva.id, tipo as IncidentType, descripcion, motivo)}
      exito="Incidencia registrada."
      onHecho={onCambio}
    >
      <label style={etiqueta}>
        Tipo de incidencia
        <select value={tipo} onChange={(e) => setTipo(e.target.value as IncidentType | '')} style={estiloCampo}>
          <option value="">Escoge el tipo…</option>
          {(Object.keys(TIPO_INCIDENCIA) as IncidentType[]).map((t) => (
            <option key={t} value={t}>
              {TIPO_INCIDENCIA[t]}
            </option>
          ))}
        </select>
      </label>
      <label style={etiqueta}>
        Qué pasó
        <textarea rows={3} maxLength={1000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} style={{ ...estiloCampo, resize: 'vertical' }} />
      </label>
    </AccionAdministrativa>
  );
};
