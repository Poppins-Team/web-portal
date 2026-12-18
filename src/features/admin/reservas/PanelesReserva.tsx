import React, { useEffect, useState } from 'react';
import { BadgeCheck, CalendarClock, Info, NotebookPen, Sparkles, TriangleAlert, Undo2, UserCheck } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { FormError } from '@/components/ui/ErrorState';
import { Avatar } from '@/components/ui/Persona';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import type { CupoLista } from '@/repositories';
import { fechaSD, isoSD } from '@/utils/dates';
import { dineroRD } from '@/utils/formato';
import { showToast } from '@/utils/toast';
import { fechaHoraDeReserva } from '@/features/reservas/formato';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { mensajeError } from '../components/Lista';
import { adminBookingRepo, adminIncidentRepo } from '../services';
import { TIPO_INCIDENCIA } from '../soporte/comun';
import type { AdminBookingDetail, IncidentType, SuggestedStaff } from '../types';
import { AVISO_PERSONAL_RETIRADO, cuposDeEmpresa, etiquetaCupo } from './comun';

const INSTRUCCIONES_MAX: number = RESTRICCIONES['PATCH /admin/reservas/{id}'].campos.instrucciones.maxLargo;

interface PropsBase {
  reserva: AdminBookingDetail;
  onClose: () => void;
  /** Se escribió en el servidor: la pantalla recarga el detalle. */
  onHecho: () => void;
}

const subtitulo = (r: AdminBookingDetail) => `${r.code} · ${fechaHoraDeReserva(r.dateTime)}`;

/** M03-P03 · «Asignar personal» y «Reasignar personal»: solo el personal sugerido por el servidor para ese horario. */
export const PanelAsignar: React.FC<PropsBase> = ({ reserva, onClose, onHecho }) => {
  const reasignar = reserva.staff !== null;
  const [sugeridos, setSugeridos] = useState<SuggestedStaff[] | null>(null);
  const [idPersonal, setIdPersonal] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    adminBookingRepo
      .suggestedStaff(reserva.id)
      .then((lista) => {
        if (!vigente) return;
        setSugeridos(lista);
        setIdPersonal(lista[0]?.id ?? '');
      })
      .catch((err) => vigente && setError(mensajeError(err, 'No se pudo cargar el personal sugerido.')));
    return () => {
      vigente = false;
    };
  }, [reserva.id]);

  const guardar = async (motivo: string): Promise<boolean> => {
    const elegido = sugeridos?.find((p) => p.id === idPersonal);
    if (!elegido) {
      setError('Escoge a alguien del personal sugerido.');
      return false;
    }
    setError(null);
    try {
      await adminBookingRepo.assignStaff(reserva.id, elegido.id, motivo, reasignar);
      showToast(`${reasignar ? 'Reasignamos' : 'Asignamos'} a ${elegido.name}. Le llega un aviso a la app.`, 'success');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, reasignar ? 'No se pudo reasignar el personal.' : 'No se pudo asignar el personal.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={reasignar ? 'Reasignar personal' : 'Asignar personal'}
      description={`${subtitulo(reserva)} · a nombre de ${reserva.companyName}`}
      icon={<UserCheck />}
      confirmLabel={reasignar ? 'Reasignar' : 'Asignar'}
      onConfirm={guardar}
      motivo
      motivoAuto={reasignar ? undefined : 'Personal elegido por su capacidad y profesionalismo'}
    >
      {reasignar && (
        <div className="sumbox">
          {reserva.staff?.name} deja de tener la reserva y se le avisa. La reserva sigue confirmada con la persona nueva, que la recibe en su app.
        </div>
      )}
      <div className="dsec">
        <Sparkles className="i14" />
        Personal sugerido
      </div>
      {sugeridos === null && !error ? (
        <p className="muted">Cargando…</p>
      ) : sugeridos?.length === 0 ? (
        <p className="muted">No hay personal sugerido para este horario.</p>
      ) : (
        <div className="pickl">
          {sugeridos?.map((p) => (
            <label key={p.id} className={idPersonal === p.id ? 'ck on' : 'ck'}>
              <input type="radio" name="sug" value={p.id} checked={idPersonal === p.id} onChange={() => setIdPersonal(p.id)} />
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar nombre={p.name} color="#CE4257" tamano={28} />
                <span>
                  <span className="t">{p.name}</span>
                  <br />
                  <span className="s">Disponible · verificada y libre en ese horario</span>
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/** M03-P04 · «Editar instrucciones del servicio» (`PATCH /admin/reservas/{id}`); vacío las borra. */
export const PanelInstrucciones: React.FC<PropsBase> = ({ reserva, onClose, onHecho }) => {
  const [texto, setTexto] = useState(reserva.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    if (texto.trim() === (reserva.notes ?? '').trim()) {
      setError('No hay cambios en las instrucciones.');
      return false;
    }
    setError(null);
    try {
      await adminBookingRepo.updateInstructions(reserva.id, texto, motivo);
      showToast(`Guardamos las instrucciones de ${reserva.code}.`, 'success');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron guardar las instrucciones.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Editar instrucciones del servicio"
      description={`${reserva.code} · las ve el personal antes de llegar`}
      icon={<NotebookPen />}
      confirmLabel="Guardar instrucciones"
      onConfirm={guardar}
      motivo
    >
      <div className="field">
        <label>Instrucciones</label>
        <textarea className="inp" name="ins" aria-label="Instrucciones" maxLength={INSTRUCCIONES_MAX} placeholder="Vacío para borrarlas" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <span className="help">Solo mientras la reserva no esté completada ni cancelada.</span>
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/** M03-P05 · «Reprogramar reserva»: otro cupo de la misma empresa y el ticket relacionado (`POST …/reprogramar`). */
export const PanelReprogramar: React.FC<PropsBase & { ticketFijo?: { id: string; code: string } }> = ({ reserva, onClose, onHecho, ticketFijo }) => {
  const [cupos, setCupos] = useState<CupoLista[] | null>(null);
  const [idCupo, setIdCupo] = useState('');
  const [idTicket, setIdTicket] = useState(ticketFijo?.id ?? (reserva.tickets.length === 1 ? reserva.tickets[0].id : ''));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    cuposDeEmpresa(reserva.companyId)
      .then((lista) => vigente && setCupos(lista))
      .catch((err) => vigente && setError(mensajeError(err, 'No se pudieron cargar los cupos de la empresa.')));
    return () => {
      vigente = false;
    };
  }, [reserva.companyId]);

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    try {
      const res = await adminBookingRepo.reschedule(reserva.id, idCupo, idTicket, motivo);
      showToast(`Reprogramamos ${reserva.code}. El hogar y el personal reciben un aviso.`, 'success');
      if (res.staffRemoved) showToast(AVISO_PERSONAL_RETIRADO(reserva.staff?.name ?? 'El personal asignado'), 'warning');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudo reprogramar la reserva.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Reprogramar reserva"
      description={`${reserva.code} · hoy: ${fechaHoraDeReserva(reserva.dateTime)}`}
      icon={<CalendarClock />}
      confirmLabel="Reprogramar"
      onConfirm={guardar}
      motivo
    >
      <div className="field">
        <label>Cupo nuevo de la misma empresa</label>
        <select className="inp" name="cupo" aria-label="Cupo nuevo" required value={idCupo} onChange={(e) => setIdCupo(e.target.value)}>
          <option value="">{cupos === null ? 'Cargando cupos…' : cupos.length === 0 ? 'La empresa no tiene cupos en los próximos días' : 'Escoge un cupo…'}</option>
          {(cupos ?? []).filter((c) => c.free > 0).map((c) => (
            <option key={c.id} value={c.id}>
              {etiquetaCupo(c, true)}
            </option>
          ))}
        </select>
        <span className="help">Solo cupos con lugar.</span>
      </div>
      {ticketFijo ? (
        <div className="field">
          <label>Ticket de la solicitud</label>
          <div className="sumbox">{ticketFijo.code}</div>
        </div>
      ) : (
        <div className="field">
          <label>Ticket de la solicitud</label>
          <select className="inp" name="tk" aria-label="Ticket de la solicitud" required value={idTicket} onChange={(e) => setIdTicket(e.target.value)}>
            <option value="">{reserva.tickets.length === 0 ? 'La reserva no tiene tickets' : 'Escoge el ticket…'}</option>
            {reserva.tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} · {TICKET_TYPE_LABELS[t.type as keyof typeof TICKET_TYPE_LABELS] ?? t.type}
              </option>
            ))}
          </select>
          {reserva.tickets.length === 0 && <span className="help">Para reprogramar, el hogar o la empresa deben abrir antes un ticket sobre esta reserva.</span>}
        </div>
      )}
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>
          Solo se reprograma una reserva agendada o confirmada. El hogar y el personal reciben un aviso.
          {reserva.staff && ` Si ${reserva.staff.name} no puede en el horario nuevo, pierde la asignación y la reserva queda confirmada sin personal.`}
        </span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/** Completar una reserva que requiere revisión: fecha y hora de fin real (`resolver-revision`, `completar`). */
export const PanelCompletarRevision: React.FC<PropsBase> = ({ reserva, onClose, onHecho }) => {
  const [fecha, setFecha] = useState(fechaSD(reserva.dateTime));
  const [hora, setHora] = useState('13:00');
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    setError(null);
    try {
      await adminBookingRepo.resolveReview(reserva.id, { action: 'completar', finishedAt: isoSD(fecha, hora) }, motivo);
      showToast(`${reserva.code} quedó completada.`, 'success');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudo completar la reserva.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Marcar como completada"
      description={`${reserva.code} · resuelve la revisión`}
      icon={<BadgeCheck />}
      confirmLabel="Marcar completada"
      onConfirm={guardar}
      motivo
    >
      {reserva.reviewReason && <div className="sumbox">{reserva.reviewReason}</div>}
      <div className="frow">
        <div className="field">
          <label>Fecha</label>
          <input className="inp" name="f" aria-label="Fecha" type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div className="field">
          <label>Hora de fin real</label>
          <input className="inp" name="h" aria-label="Hora de fin real" type="time" required value={hora} onChange={(e) => setHora(e.target.value)} />
        </div>
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>El pago queda listo para liquidar a la empresa.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/** Cancelar una reserva que requiere revisión con reembolso total o parcial, hasta lo que pagó el hogar. */
export const PanelCancelarRevision: React.FC<PropsBase> = ({ reserva, onClose, onHecho }) => {
  const cobrado = reserva.payment ? Math.max(0, reserva.payment.chargedRD - reserva.payment.refundedRD) : 0;
  const [monto, setMonto] = useState(String(cobrado));
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    const valor = Number(monto);
    if (!Number.isFinite(valor) || valor < 0 || valor > cobrado) {
      setError(`El reembolso va de ${dineroRD(0)} hasta ${dineroRD(cobrado)}.`);
      return false;
    }
    setError(null);
    try {
      const res = await adminBookingRepo.resolveReview(reserva.id, { action: 'cancelar', refundRD: valor }, motivo);
      showToast(`Cancelamos ${reserva.code} y enviamos el reembolso de ${dineroRD(res.refundRD)}.`, 'warning');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudo cancelar la reserva.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Cancelar y reembolsar"
      description={`${reserva.code} · resuelve la revisión`}
      icon={<Undo2 />}
      confirmLabel="Cancelar y reembolsar"
      onConfirm={guardar}
      danger
      motivo
    >
      {reserva.reviewReason && <div className="sumbox">{reserva.reviewReason}</div>}
      <div className="field">
        <label>Monto a reembolsar (RD$)</label>
        <input className="inp" name="m" aria-label="Monto a reembolsar (RD$)" type="number" required min={0} max={cobrado} step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} />
        <span className="help">Hasta {dineroRD(cobrado)}, lo que pagó el hogar.</span>
      </div>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};

/**
 * «Nueva incidencia» desde el detalle (BACKEND-3 G7, `support_operations`): se registra a nombre del personal asignado y
 * solo en camino o durante el servicio. No está en el HTML de M03; usa el mismo panel lateral que los demás.
 */
export const PanelNuevaIncidencia: React.FC<PropsBase> = ({ reserva, onClose, onHecho }) => {
  const [tipo, setTipo] = useState<IncidentType | ''>('');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<string | null>(null);

  const guardar = async (motivo: string): Promise<boolean> => {
    const texto = descripcion.trim();
    if (!tipo) {
      setError('Escoge el tipo de incidencia.');
      return false;
    }
    if (texto.length < 3) {
      setError('Describe lo que pasó (al menos 3 caracteres).');
      return false;
    }
    setError(null);
    try {
      await adminIncidentRepo.create(reserva.id, tipo, texto, motivo);
      showToast('Incidencia registrada.', 'success');
      onHecho();
      return true;
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar la incidencia.'));
      return false;
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Nueva incidencia"
      description={`${reserva.code} · a nombre de ${reserva.staff?.name ?? 'el personal asignado'}`}
      icon={<TriangleAlert />}
      confirmLabel="Registrar la incidencia"
      onConfirm={guardar}
      motivo
    >
      <div className="field">
        <label>Tipo de incidencia</label>
        <select className="inp" name="tipo" aria-label="Tipo de incidencia" required value={tipo} onChange={(e) => setTipo(e.target.value as IncidentType | '')}>
          <option value="">Escoge el tipo…</option>
          {(Object.keys(TIPO_INCIDENCIA) as IncidentType[]).map((t) => (
            <option key={t} value={t}>
              {TIPO_INCIDENCIA[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Qué pasó</label>
        <textarea className="inp" name="desc" aria-label="Qué pasó" required maxLength={1000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </div>
      <p className="note" style={{ margin: 0 }}>
        <Info />
        <span>Le llega un aviso a la empresa, a operaciones y a soporte. Queda abierta en Soporte → Incidencias del personal.</span>
      </p>
      <FormError message={error ?? undefined} />
    </Drawer>
  );
};
