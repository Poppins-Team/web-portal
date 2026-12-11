import React, { useState } from 'react';
import { AccionAdministrativa } from '../gestion/AccionAdministrativa';
import { adminBookingRepo } from '../services';
import { estiloCampo, mensajeError } from '../components/Lista';
import type { AdminBookingDetail, SuggestedStaff } from '../types';
import { formatCurrencyRD } from '@/utils/format';
import { isoSD } from '@/utils/dates';

const etiqueta: React.CSSProperties = { fontSize: 12, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 };

interface Props {
  reserva: AdminBookingDetail;
  /** Después de una escritura: recargar el detalle y la lista. */
  onCambio: () => void;
}

/**
 * Acciones del detalle de una reserva desde el backoffice (ORDEN-ALAN-WEB-5 Y6, BACKEND-3 G6), todas con
 * `manage_bookings`, sus consecuencias y el motivo (5 a 500):
 * - asignar o reasignar solo a alguien del personal sugerido (`GET /admin/reservas/{id}/personal-sugerido`);
 * - editar las instrucciones del servicio (no hay notas internas);
 * - cancelar por intervención;
 * - resolver una reserva que requiere revisión: completarla o cancelarla con reembolso total o parcial.
 * Reprogramar no está aquí: sale solo desde un ticket del hogar o de la empresa.
 */
export const AccionesReserva: React.FC<Props> = ({ reserva, onCambio }) => {
  const [sugeridos, setSugeridos] = useState<SuggestedStaff[] | null>(null);
  const [errorSugeridos, setErrorSugeridos] = useState<string | null>(null);
  const [idPersonal, setIdPersonal] = useState('');
  const [instrucciones, setInstrucciones] = useState(reserva.notes ?? '');
  const [finFecha, setFinFecha] = useState('');
  const [finHora, setFinHora] = useState('');
  const [reembolso, setReembolso] = useState<'total' | 'parcial'>('total');
  const [montoParcial, setMontoParcial] = useState('');

  const activa = reserva.status !== 'completada' && reserva.status !== 'cancelada';
  const reasignar = reserva.staff !== null;
  /** Lo cobrado que aún no se devolvió: el tope del reembolso. */
  const cobrado = reserva.payment ? Math.max(0, reserva.payment.chargedRD - reserva.payment.refundedRD) : 0;

  const cargarSugeridos = () => {
    setIdPersonal('');
    setSugeridos(null);
    setErrorSugeridos(null);
    adminBookingRepo
      .suggestedStaff(reserva.id)
      .then(setSugeridos)
      .catch((err) => setErrorSugeridos(mensajeError(err, 'No se pudo cargar el personal sugerido.')));
  };

  return (
    <>
      {reserva.status === 'confirmada' && (
        <AccionAdministrativa
          capacidad="manage_bookings"
          etiqueta={reasignar ? 'Reasignar personal' : 'Asignar personal'}
          titulo={reasignar ? 'Reasignar personal' : 'Asignar personal'}
          consecuencias={
            reasignar
              ? [
                  `${reserva.staff?.name ?? 'La persona asignada'} deja de tener la reserva y se le avisa.`,
                  'La reserva sigue confirmada con la persona nueva, que la recibe en su app.',
                ]
              : ['La persona recibe la reserva en su app.', 'Solo aparece el personal que la empresa podría asignar en ese horario.']
          }
          onAbrir={cargarSugeridos}
          validar={() => (idPersonal ? null : 'Escoge a alguien del personal sugerido.')}
          ejecutar={(motivo) => adminBookingRepo.assignStaff(reserva.id, idPersonal, motivo, reasignar)}
          exito={reasignar ? 'Reasignamos el personal.' : 'Asignamos el personal.'}
          onHecho={onCambio}
        >
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Personal sugerido</legend>
            {errorSugeridos ? (
              <p role="alert" style={{ fontSize: 12, color: '#c0392b', margin: 0 }}>
                {errorSugeridos}
              </p>
            ) : sugeridos === null ? (
              <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
                Cargando…
              </p>
            ) : sugeridos.length === 0 ? (
              <p className="proto-muted" style={{ fontSize: 12, margin: 0 }}>
                No hay personal sugerido para este horario.
              </p>
            ) : (
              sugeridos.map((p) => (
                <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <input type="radio" name={`personal-${reserva.id}`} value={p.id} checked={idPersonal === p.id} onChange={() => setIdPersonal(p.id)} />
                  {p.name}
                </label>
              ))
            )}
          </fieldset>
        </AccionAdministrativa>
      )}

      {activa && (
        <AccionAdministrativa
          capacidad="manage_bookings"
          etiqueta="Editar instrucciones"
          titulo="Editar instrucciones"
          consecuencias={['La empresa y el personal ven las instrucciones nuevas.', 'Los precios de la reserva no cambian.']}
          onAbrir={() => setInstrucciones(reserva.notes ?? '')}
          validar={() => (instrucciones.trim() === (reserva.notes ?? '').trim() ? 'No hay cambios en las instrucciones.' : null)}
          ejecutar={(motivo) => adminBookingRepo.updateInstructions(reserva.id, instrucciones, motivo)}
          exito="Guardamos las instrucciones."
          onHecho={onCambio}
        >
          <label style={etiqueta}>
            Instrucciones del servicio
            <textarea rows={3} value={instrucciones} onChange={(e) => setInstrucciones(e.target.value)} style={estiloCampo} />
          </label>
        </AccionAdministrativa>
      )}

      {reserva.requiresReview && activa && (
        <>
          <AccionAdministrativa
            capacidad="manage_bookings"
            etiqueta="Marcar como completada"
            titulo="Marcar como completada"
            consecuencias={['La reserva pasa a Completada con la hora de fin que indiques.', 'Se quita la marca de revisión.']}
            onAbrir={() => {
              setFinFecha('');
              setFinHora('');
            }}
            validar={() => (finFecha && finHora ? null : 'Indica la fecha y la hora en que terminó el servicio.')}
            ejecutar={(motivo) => adminBookingRepo.resolveReview(reserva.id, { action: 'completar', finishedAt: isoSD(finFecha, finHora) }, motivo)}
            exito="La reserva quedó completada."
            onHecho={onCambio}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <label style={etiqueta}>
                Fecha de fin
                <input type="date" value={finFecha} onChange={(e) => setFinFecha(e.target.value)} style={estiloCampo} />
              </label>
              <label style={etiqueta}>
                Hora de fin
                <input type="time" value={finHora} onChange={(e) => setFinHora(e.target.value)} style={estiloCampo} />
              </label>
            </div>
          </AccionAdministrativa>

          <AccionAdministrativa
            capacidad="manage_bookings"
            etiqueta="Cancelar y reembolsar"
            titulo="Cancelar y reembolsar"
            peligrosa
            consecuencias={[
              'La reserva pasa a Cancelada y se quita la marca de revisión.',
              'El hogar recibe el reembolso que indiques; lo demás queda retenido para la empresa.',
            ]}
            onAbrir={() => {
              setReembolso('total');
              setMontoParcial('');
            }}
            validar={() => {
              if (reembolso === 'total') return null;
              const monto = Number(montoParcial);
              if (!montoParcial || !Number.isFinite(monto) || monto <= 0) return 'Escribe el monto a reembolsar.';
              if (monto > cobrado) return `El reembolso no puede pasar de ${formatCurrencyRD(cobrado)}.`;
              return null;
            }}
            ejecutar={(motivo) =>
              adminBookingRepo.resolveReview(
                reserva.id,
                { action: 'cancelar', refundRD: reembolso === 'total' ? cobrado : Number(montoParcial) },
                motivo
              )
            }
            exito={(r) => `La reserva quedó cancelada. Reembolso: ${formatCurrencyRD((r as { refundRD: number }).refundRD)}.`}
            onHecho={onCambio}
          >
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
              <legend style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Reembolso</legend>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="radio" name={`reembolso-${reserva.id}`} checked={reembolso === 'total'} onChange={() => setReembolso('total')} />
                Total ({formatCurrencyRD(cobrado)})
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="radio" name={`reembolso-${reserva.id}`} checked={reembolso === 'parcial'} onChange={() => setReembolso('parcial')} />
                Parcial
              </label>
              {reembolso === 'parcial' && (
                <label style={etiqueta}>
                  Monto a reembolsar (RD$)
                  <input type="number" min={0} max={cobrado} step="0.01" value={montoParcial} onChange={(e) => setMontoParcial(e.target.value)} style={estiloCampo} />
                </label>
              )}
            </fieldset>
          </AccionAdministrativa>
        </>
      )}

      {activa && (
        <AccionAdministrativa
          capacidad="manage_bookings"
          etiqueta="✕ Cancelar por intervención"
          titulo={`Cancelar la reserva ${reserva.code} por intervención`}
          confirmar="Confirmar cancelación"
          peligrosa
          consecuencias={['La reserva se cancela y se libera el cupo.', 'El servidor calcula el reembolso que le toca al hogar.']}
          ejecutar={(motivo) => adminBookingRepo.cancelByIntervention(reserva.id, motivo)}
          exito={(r) => `Reserva ${reserva.code} cancelada por intervención. Reembolso: ${formatCurrencyRD((r as { refundRD: number }).refundRD)}.`}
          onHecho={onCambio}
        />
      )}
    </>
  );
};
