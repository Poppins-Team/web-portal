import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, CalendarDays, RotateCcw, Send, SlidersHorizontal, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ESTADO_TICKET, PRIORIDAD_TICKET } from '@/components/ui/estadosInsignia';
import { MensajesTicket } from '@/features/tickets/HiloTicket';
import { fechaHoraSD } from '@/utils/formato';
import { useRefresco } from '@/hooks/useRefresco';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/utils/cn';
import { showToast } from '@/utils/toast';
import { TICKET_TYPE_LABELS } from '@/utils/metrics';
import { usePuede } from '../capacidades';
import { HistorialBitacora } from '../components/Detalle';
import { mensajeError } from '../components/Lista';
import { PanelNuevaReserva } from '../reservas/PanelNuevaReserva';
import { ReprogramarReserva } from '../reservas/ReprogramarReserva';
import { adminBookingRepo, adminTicketRepo, adminUserRepo } from '../services';
import { useAdminAuthStore } from '../store';
import type { SupportTicketDetail } from '../types';
import { DialogoReabrir, DialogoResolver, PanelTipoPrioridad } from './DialogosTicket';
import { SlaTicket } from './SlaTicket';

const AUTORES = { hogar: 'Hogar', empresa: 'Empresa', soporte: 'Soporte Poppins' };

/** Código de la reserva y nombre del administrador asignado: solo del ticket que está a la vista. */
function useDatosDelTicket(ticket: SupportTicketDetail | null) {
  const puede = usePuede();
  const yo = useAdminAuthStore((s) => s.user);
  const [codigo, setCodigo] = useState<{ id: string; valor: string } | null>(null);
  const [admin, setAdmin] = useState<{ id: string; nombre: string } | null>(null);
  const idReserva = ticket?.bookingId && puede('view_bookings') ? ticket.bookingId : null;
  const idAsignado = ticket?.assignedAdminId ?? null;
  const otro = idAsignado && idAsignado !== yo?.id && puede('view_accounts') ? idAsignado : null;

  useEffect(() => {
    if (!idReserva) return;
    let vigente = true;
    adminBookingRepo
      .getById(idReserva)
      .then((r) => vigente && setCodigo({ id: idReserva, valor: r.code }))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [idReserva]);

  useEffect(() => {
    if (!otro) return;
    let vigente = true;
    adminUserRepo
      .getById('administrador', otro)
      .then((c) => vigente && setAdmin({ id: otro, nombre: c.name }))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [otro]);

  const asignado = !idAsignado ? 'Nadie' : idAsignado === yo?.id ? yo.name : admin?.id === idAsignado ? admin.nombre : 'Otro administrador';
  return { codigoReserva: codigo?.id === idReserva ? codigo?.valor : undefined, asignado, esMio: idAsignado !== null && idAsignado === yo?.id };
}

type Ventana = 'tipo' | 'resolver' | 'reabrir' | 'reserva' | null;

/** M13-V01 · El ticket escogido: datos, conversación y sus acciones (`support_operations`). */
export const DetalleTicket: React.FC<{ id: string; onCambio: () => void }> = ({ id, onCambio }) => {
  const puede = usePuede();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<SupportTicketDetail | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [respuesta, setRespuesta] = useState('');
  const [sinRespuesta, setSinRespuesta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [ventana, setVentana] = useState<Ventana>(null);
  const { codigoReserva, asignado, esMio } = useDatosDelTicket(ticket?.id === id ? ticket : null);

  const cargar = useCallback(async () => {
    try {
      setErrorCarga(null);
      setTicket(await adminTicketRepo.getById(id));
    } catch (err) {
      setErrorCarga(err);
    }
  }, [id]);

  useEffect(() => {
    void cargar();
  }, [cargar]);
  useRefresco(() => void cargar());

  if (errorCarga) {
    return (
      <section className="card">
        <ErrorState message={mensajeError(errorCarga, 'No se pudo cargar el ticket.')} onRetry={() => void cargar()} />
      </section>
    );
  }
  if (!ticket || ticket.id !== id) {
    return (
      <section className="card cb">
        <LoadingSkeleton rows={4} />
      </section>
    );
  }

  const resuelto = ticket.status === 'resuelto';
  const gestiona = puede('support_operations');
  const agenda = puede('manage_bookings') && !resuelto;
  const cambiado = (t: SupportTicketDetail) => {
    setTicket(t);
    onCambio();
  };

  const asignarme = async () => {
    setOcupado(true);
    try {
      cambiado(await adminTicketRepo.assign(ticket.id));
      showToast(`Te asignaste ${ticket.code}. Pasa a En proceso.`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo asignar el ticket.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const responder = async () => {
    if (!respuesta.trim()) {
      setSinRespuesta(true);
      showToast('Escribe la respuesta.', 'error');
      return;
    }
    setOcupado(true);
    try {
      await adminTicketRepo.reply(ticket.id, respuesta);
      setRespuesta('');
      showToast('Respuesta enviada. Le avisamos a quien abrió el ticket.', 'success');
      await cargar();
      onCambio();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar la respuesta.'), 'error');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="card">
      <div className="ch" style={{ flexWrap: 'wrap' }}>
        <div>
          <h3>
            <span className="mono">{ticket.code}</span> · {TICKET_TYPE_LABELS[ticket.type]}
          </h3>
          <div className="d">
            Abierto el {fechaHoraSD(ticket.createdAt)} por {ticket.openedBy === 'hogar' ? 'un hogar' : 'una empresa'}
            {ticket.company && ` · ${ticket.company.name}`} · Prioridad asignada por el sistema: <b>{PRIORIDAD_TICKET[ticket.priority][0]}</b>
          </div>
        </div>
        <div className="r">
          <Badge tono={ESTADO_TICKET[ticket.status][1]}>{ESTADO_TICKET[ticket.status][0]}</Badge>
          {ticket.bookingId && puede('view_bookings') && (
            <Link className="btn sm" to={`/admin/reservas/${ticket.bookingId}`}>
              <CalendarDays className="i14" />
              Ver reserva {codigoReserva}
            </Link>
          )}
        </div>
      </div>
      <div className="cb" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12 }}>
        <span className="muted">
          SLA: <SlaTicket vence={ticket.slaDueAt} estado={ticket.status} />
        </span>
        <span className="muted">
          Asignado a: <b style={{ color: 'var(--ink)' }}>{asignado}</b>
        </span>
      </div>
      <MensajesTicket mensajes={ticket.messages} propio="soporte" autores={AUTORES} />
      <div className="cb" style={{ paddingTop: 14 }} role="region" aria-label="Acciones">
        {resuelto ? (
          <>
            <p className="note" style={{ margin: 0 }}>
              <BadgeCheck />
              <span>
                <b>Resolución:</b> {ticket.resolution ?? 'Sin nota adicional.'} Este ticket está resuelto y no admite nuevas respuestas.
              </span>
            </p>
            {gestiona && (
              <div style={{ marginTop: 10 }}>
                <button type="button" className="btn" onClick={() => setVentana('reabrir')}>
                  <RotateCcw className="i14" />
                  Reabrir ticket
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {gestiona && (
              <div className="field">
                <textarea
                  className={cn('inp', sinRespuesta && 'err')}
                  aria-label="Responder al ticket"
                  placeholder="Responder al ticket…"
                  maxLength={4000}
                  value={respuesta}
                  onChange={(e) => {
                    setRespuesta(e.target.value);
                    setSinRespuesta(false);
                  }}
                />
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10, flexWrap: 'wrap' }}>
              {agenda && ticket.openedBy === 'hogar' && ticket.householdId && (
                <button type="button" className="btn" onClick={() => setVentana('reserva')}>
                  Nueva reserva
                </button>
              )}
              {agenda && ticket.bookingId && <ReprogramarReserva key={`reprogramar-${ticket.id}`} ticket={ticket} idReserva={ticket.bookingId} />}
              {gestiona && (
                <>
                  <button type="button" className="btn" onClick={() => setVentana('tipo')}>
                    <SlidersHorizontal className="i14" />
                    Tipo y prioridad
                  </button>
                  {!esMio && (
                    <button type="button" className="btn" disabled={ocupado} onClick={() => void asignarme()}>
                      <UserCheck className="i14" />
                      Asignarme el ticket
                    </button>
                  )}
                  <button type="button" className="btn" onClick={() => setVentana('resolver')}>
                    <BadgeCheck className="i14" />
                    Marcar resuelto
                  </button>
                  <button type="button" className="btn pri" disabled={ocupado} onClick={() => void responder()}>
                    <Send className="i14" />
                    Enviar respuesta
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
      <div className="cb">
        <HistorialBitacora entidad="ticket_soporte" idEntidad={ticket.id} />
      </div>

      {ventana === 'tipo' && <PanelTipoPrioridad ticket={ticket} onCerrar={() => setVentana(null)} onHecho={cambiado} />}
      {ventana === 'resolver' && <DialogoResolver ticket={ticket} onCerrar={() => setVentana(null)} onHecho={cambiado} />}
      {ventana === 'reabrir' && <DialogoReabrir ticket={ticket} onCerrar={() => setVentana(null)} onHecho={cambiado} />}
      {ventana === 'reserva' && (
        <PanelNuevaReserva
          ticket={ticket}
          onClose={() => setVentana(null)}
          onCreada={(r) => {
            showToast(`Creamos ${r.code}. El hogar tiene 25 minutos para completar el pago.`, 'success');
            setVentana(null);
            navigate(`/admin/reservas/${r.id}`);
          }}
        />
      )}
    </section>
  );
};
