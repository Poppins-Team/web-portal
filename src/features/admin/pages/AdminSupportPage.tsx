import React, { useCallback, useEffect, useState } from 'react';
import { adminTicketRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { SupportTicketDetail, TicketKind, TicketPriority, TicketStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { CampoBusqueda, FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { useAdminAuthStore } from '../store';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IncidenciasSoporte } from './IncidenciasSoporte';
import { PanelNuevaReserva } from '../reservas/PanelNuevaReserva';
import { ReprogramarReserva } from '../reservas/ReprogramarReserva';
import { NuevoTicket } from '../soporte/NuevoTicket';
import { AccionesTicket } from '../soporte/AccionesTicket';
import { EnviarAviso } from '../soporte/EnviarAviso';
import { useRefresco } from '@/hooks/useRefresco';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateTime } from '@/utils/format';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_BADGE,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
} from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const ESTADOS: { valor: '' | TicketStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'abierto', etiqueta: TICKET_STATUS_LABELS.abierto },
  { valor: 'en_proceso', etiqueta: TICKET_STATUS_LABELS.en_proceso },
  { valor: 'respondido', etiqueta: TICKET_STATUS_LABELS.respondido },
  { valor: 'resuelto', etiqueta: TICKET_STATUS_LABELS.resuelto },
];

const AUTOR: Record<string, string> = { hogar: 'Hogar', empresa: 'Empresa', soporte: 'Soporte Poppins' };

const ORDEN = [
  { valor: 'fechaCreacion', etiqueta: 'Fecha de creación' },
  { valor: 'slaVencimiento', etiqueta: 'Vencimiento del SLA' },
  { valor: 'prioridad', etiqueta: 'Prioridad' },
];

const TIPOS = (Object.keys(TICKET_TYPE_LABELS) as TicketKind[]).map((t) => ({ valor: t, etiqueta: TICKET_TYPE_LABELS[t] }));

/**
 * A08 · Soporte (/admin/soporte). Filtros del servidor en la URL (estado, prioridad, SLA, tipo,
 * quién lo abrió, código, asignados a mí, empresa, fechas y orden), paginación de 25 y actualización
 * al volver a la pestaña y cada 60 s. El detalle se abre en un panel lateral (`?id=`) con el
 * historial de la bitácora. Los reembolsos se gestionan en Pagos.
 *
 * Y6 (G6): con `manage_bookings`, "Nueva reserva" en un ticket abierto por un hogar y "Reprogramar" en un ticket ligado a
 * una reserva (del hogar o de la empresa). Fuera de un ticket no se reprograma.
 *
 * Y7 (G7): con `support_operations`, "Nuevo ticket" a nombre de un hogar o de una empresa, "Reabrir" uno resuelto y
 * "Cambiar tipo o prioridad" (el servidor recalcula el SLA). Todo con motivo.
 */
const TicketsSoporte: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | TicketStatus;
  const prioridad = url.get('prioridad') as '' | TicketPriority;
  const sla = url.get('sla') as '' | 'vencido' | 'por_vencer';
  const tipo = url.get('tipo') as '' | TicketKind;
  const abiertoPor = url.get('abiertoPor') as '' | 'hogar' | 'empresa';
  const codigo = url.get('codigo');
  const idAdministrador = url.get('idAdministrador');
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const yo = useAdminAuthStore((st) => st.user);
  const navigate = useNavigate();

  const lista = useListaServidor(
    () =>
      adminTicketRepo.list({
        estado: estado || undefined,
        prioridad: prioridad || undefined,
        sla: sla || undefined,
        tipo: tipo || undefined,
        abiertoPor: abiertoPor || undefined,
        codigo,
        idAdministrador,
        idEmpresa,
        desde,
        hasta,
        orden: (orden || undefined) as 'prioridad' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [estado, prioridad, sla, tipo, abiertoPor, codigo, idAdministrador, idEmpresa, desde, hasta, orden, direccion, url.pagina].join('|'),
    true
  );

  const selectedId = url.abierto;
  const [detail, setDetail] = useState<SupportTicketDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [nuevaReserva, setNuevaReserva] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canManage = puede('support_operations');

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      setDetailError(null);
      setDetail(await adminTicketRepo.getById(id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useRefresco(() => void loadDetail(selectedId));

  const refrescar = async () => {
    await Promise.all([lista.recargar(), loadDetail(selectedId)]);
  };

  const handleAssignMe = async () => {
    if (!detail) return;
    setSubmitting(true);
    try {
      setDetail(await adminTicketRepo.assign(detail.id));
      showToast(`Ticket ${detail.code} asignado a ti.`, 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo asignar el ticket.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    setSubmitting(true);
    try {
      await adminTicketRepo.reply(detail.id, replyText);
      setReplyText('');
      showToast('Respuesta enviada.', 'success');
      await refrescar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar la respuesta.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async () => {
    if (!detail) return;
    if (!resolutionText.trim()) {
      showToast('Ingresa una nota de resolución.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      setDetail(await adminTicketRepo.resolve(detail.id, resolutionText));
      setResolutionText('');
      showToast(`Ticket ${detail.code} marcado como resuelto.`, 'success');
      await lista.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo resolver el ticket.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ESTADOS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
        <select
          className="fselect"
          value={prioridad}
          onChange={(e) => url.set({ prioridad: e.target.value || undefined })}
          aria-label="Filtrar por prioridad"
        >
          <option value="">Cualquier prioridad</option>
          <option value="alta">Prioridad alta</option>
          <option value="media">Prioridad media</option>
          <option value="baja">Prioridad baja</option>
        </select>
        <select
          className="fselect"
          value={sla}
          onChange={(e) => url.set({ sla: e.target.value || undefined })}
          aria-label="Filtrar por SLA"
        >
          <option value="">Cualquier SLA</option>
          <option value="vencido">SLA vencido</option>
          <option value="por_vencer">SLA por vencer</option>
        </select>
        {yo && (
          <div
            className={`fchip ${idAdministrador === yo.id ? 'on' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => url.set({ idAdministrador: idAdministrador === yo.id ? undefined : yo.id })}
          >
            Asignados a mí
          </div>
        )}
      </div>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <CampoBusqueda valor={codigo} onCambiar={(v) => url.set({ codigo: v })} placeholder="Código del ticket…" etiqueta="Buscar por código de ticket" ancho={200} />
        <FiltroSelect etiqueta="Tipo" valor={tipo} opciones={TIPOS} onCambiar={(v) => url.set({ tipo: v })} />
        <FiltroSelect
          etiqueta="Abierto por"
          valor={abiertoPor}
          opciones={[
            { valor: 'hogar', etiqueta: 'Hogar' },
            { valor: 'empresa', etiqueta: 'Empresa' },
          ]}
          onCambiar={(v) => url.set({ abiertoPor: v })}
        />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
      </div>

      <div>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets {lista.data ? `(${lista.data.total})` : ''}</div>
            <NuevoTicket
              onCreado={(t) => {
                setDetail(t);
                url.abrir(t.id);
                void lista.recargar();
              }}
            />
          </div>
          <EstadoLista
            data={lista.data}
            loading={lista.loading}
            error={lista.error}
            onRetry={lista.recargar}
            fallback="No se pudieron cargar los tickets."
            vacio="No hay tickets con estos filtros."
            onPagina={url.setPagina}
          >
            {(items) =>
              items.map((t) => (
                <div
                  key={t.id}
                  className="vitem"
                  onClick={() => url.abrir(t.id)}
                  style={{
                    cursor: 'pointer',
                    borderColor: selectedId === t.id ? 'var(--wine)' : undefined,
                    background: selectedId === t.id ? '#fdf6f2' : '#fff',
                  }}
                >
                  <div className="info">
                    <div className="nm">
                      {t.code} · {TICKET_TYPE_LABELS[t.type]}
                    </div>
                    <div className="proto-muted">
                      {t.openedBy === 'hogar' ? 'Hogar' : 'Empresa'} · Prioridad {TICKET_PRIORITY_LABELS[t.priority]}
                      {t.slaDueAt ? ` · SLA ${formatDateTime(t.slaDueAt)}` : ''}
                      {t.assignedAdminId ? '' : ' · Sin asignar'}
                    </div>
                  </div>
                  <span className={`proto-badge ${TICKET_STATUS_BADGE[t.status]}`}>{TICKET_STATUS_LABELS[t.status]}</span>
                </div>
              ))
            }
          </EstadoLista>
        </div>

        <PanelDetalle abierto={Boolean(selectedId)} onCerrar={url.cerrar} titulo={detail ? `Ticket ${detail.code}` : 'Ticket'} descripcion="Detalle del ticket">
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar el ticket.')} onRetry={() => loadDetail(selectedId)} />
          ) : !detail || detail.id !== selectedId ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {detail.code} · {TICKET_TYPE_LABELS[detail.type]}
                  </div>
                  <div className="proto-muted">
                    Prioridad: <b>{TICKET_PRIORITY_LABELS[detail.priority]}</b> ·{' '}
                    {detail.assignedAdminId ? 'Asignado' : 'Sin asignar'}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[detail.status]}`}>{TICKET_STATUS_LABELS[detail.status]}</span>
              </div>

              {detail.bookingId && puede('view_bookings') && (
                <button className="tbtn" style={{ alignSelf: 'flex-start' }} onClick={() => navigate(`/admin/reservas?id=${detail.bookingId}`)}>
                  Ver la reserva →
                </button>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{ padding: '10px 12px', borderRadius: 10, background: '#faf4f0', border: '1px solid var(--line)', fontSize: 12.5 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <b style={{ color: 'var(--wine)', fontSize: 11 }}>{AUTOR[m.author] ?? m.author}</b>
                      <span className="proto-muted" style={{ fontSize: 10.5 }}>
                        {formatDateTime(m.timestamp)}
                      </span>
                    </div>
                    {/* G7: el asunto de un ticket abierto por el administrador va en la primera línea del primer mensaje. */}
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.body}</div>
                  </div>
                ))}
              </div>

              {detail.status === 'resuelto' && (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  Resuelto: <b>{detail.resolution ?? 'Sin nota adicional.'}</b>
                </div>
              )}

              <EspacioAcciones>
              {detail.status !== 'resuelto' && canManage && (
                  <>
                    <button className="tbtn" style={{ alignSelf: 'flex-start' }} disabled={submitting} onClick={handleAssignMe}>
                      Asignarme el ticket
                    </button>
                    <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <textarea
                        rows={2}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Responder al ticket…"
                        style={estiloCampo}
                      />
                      <button type="submit" className="tbtn pri" disabled={submitting || !replyText.trim()}>
                        Enviar respuesta
                      </button>
                    </form>

                    <div style={{ paddingTop: 10, borderTop: '1px solid var(--line)', display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        value={resolutionText}
                        onChange={(e) => setResolutionText(e.target.value)}
                        placeholder="Nota de resolución para cerrar como resuelto…"
                        style={{ ...estiloCampo, flex: 1, width: 'auto' }}
                      />
                      <button className="tbtn" disabled={submitting} onClick={handleResolve}>
                        Marcar resuelto
                      </button>
                    </div>
                  </>
              )}
              {/* Y7 (G7): reabrir si está resuelto; si no, cambiar tipo o prioridad. */}
              <AccionesTicket
                key={`${detail.id}-${detail.status}-${detail.type}-${detail.priority}`}
                ticket={detail}
                onCambio={(t) => {
                  setDetail(t);
                  void lista.recargar();
                }}
              />
              {/* Y6 (G6): reservas desde un ticket, con `manage_bookings`. Nueva reserva, solo si lo abrió un hogar. */}
              {detail.status !== 'resuelto' && puede('manage_bookings') && detail.openedBy === 'hogar' && detail.householdId && (
                <>
                  <button type="button" className="tbtn pri" style={{ alignSelf: 'flex-start' }} onClick={() => setNuevaReserva(true)}>
                    Nueva reserva
                  </button>
                  {nuevaReserva && (
                    <PanelNuevaReserva
                      key={`nueva-${detail.id}`}
                      ticket={detail}
                      onClose={() => setNuevaReserva(false)}
                      onCreada={(r) => {
                        showToast(`Creamos ${r.code}. El hogar tiene 25 minutos para completar el pago.`, 'success');
                        setNuevaReserva(false);
                        navigate(`/admin/reservas/${r.id}`);
                      }}
                    />
                  )}
                </>
              )}
              {detail.status !== 'resuelto' && puede('manage_bookings') && detail.bookingId && (
                <ReprogramarReserva key={`reprogramar-${detail.id}`} ticket={detail} idReserva={detail.bookingId} />
              )}
              </EspacioAcciones>

              <HistorialBitacora entidad="ticket_soporte" idEntidad={detail.id} />
            </div>
          )}
        </PanelDetalle>
      </div>
    </>
  );
};

type VistaSoporte = 'tickets' | 'incidencias' | 'avisos';

/**
 * A08 · Soporte: pestañas "Tickets" e "Incidencias del personal" (X3, WEB-014) y, con `send_notifications`, "Enviar aviso"
 * (Y7). La pestaña vive en la URL (`vista`); cambiarla borra los filtros de la otra, que no aplican.
 */
export const AdminSupportPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const puede = usePuede();
  const conAvisos = puede('send_notifications');
  const pedida = params.get('vista');
  const vista: VistaSoporte = pedida === 'incidencias' ? 'incidencias' : pedida === 'avisos' && conAvisos ? 'avisos' : 'tickets';
  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }} aria-label="Secciones de soporte">
        <Chips<VistaSoporte>
          opciones={[
            { valor: 'tickets', etiqueta: 'Tickets' },
            { valor: 'incidencias', etiqueta: 'Incidencias del personal' },
            ...(conAvisos ? [{ valor: 'avisos' as const, etiqueta: 'Enviar aviso' }] : []),
          ]}
          valor={vista}
          onCambiar={(v) => setParams(v === 'tickets' ? {} : { vista: v }, { replace: true })}
        />
      </div>
      {vista === 'incidencias' ? <IncidenciasSoporte /> : vista === 'avisos' ? <EnviarAviso /> : <TicketsSoporte />}
    </div>
  );
};

export default AdminSupportPage;
