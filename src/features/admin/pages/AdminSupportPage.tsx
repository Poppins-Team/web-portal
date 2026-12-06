import React, { useCallback, useEffect, useState } from 'react';
import { adminTicketRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { SupportTicketDetail, TicketPriority, TicketStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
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

/**
 * A08 · Soporte e incidencias (/admin/soporte). Filtros del servidor (estado, prioridad y SLA),
 * paginación de 25 y actualización al volver a la pestaña y cada 60 s. La prioridad la fija el
 * servidor; los reembolsos se gestionan en Pagos.
 */
export const AdminSupportPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | TicketStatus;
  const prioridad = url.get('prioridad') as '' | TicketPriority;
  const sla = url.get('sla') as '' | 'vencido' | 'por_vencer';

  const lista = useListaServidor(
    () =>
      adminTicketRepo.list({
        estado: estado || undefined,
        prioridad: prioridad || undefined,
        sla: sla || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${estado}|${prioridad}|${sla}|${url.pagina}`,
    true
  );

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<SupportTicketDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [replyText, setReplyText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canManage = actor ? hasPermission(actor.role, 'tickets:manage') : false;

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
    if (!selectedId && lista.data?.items[0]) setSelectedId(lista.data.items[0].id);
  }, [lista.data, selectedId]);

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
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ESTADOS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
        <select
          className="fselect"
          style={{ marginLeft: 'auto' }}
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
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets {lista.data ? `(${lista.data.total})` : ''}</div>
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
                  onClick={() => setSelectedId(t.id)}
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

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar el ticket.')} onRetry={() => loadDetail(selectedId)} />
          ) : !selectedId ? (
            <p className="proto-muted">Selecciona un ticket.</p>
          ) : !detail ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {detail.code} · {TICKET_TYPE_LABELS[detail.type]}
                  </div>
                  <div className="proto-muted">
                    Prioridad (servidor): <b>{TICKET_PRIORITY_LABELS[detail.priority]}</b> ·{' '}
                    {detail.assignedAdminId ? 'Asignado' : 'Sin asignar'}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[detail.status]}`}>{TICKET_STATUS_LABELS[detail.status]}</span>
              </div>

              {canManage && detail.status !== 'resuelto' && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="tbtn" disabled={submitting} onClick={handleAssignMe}>
                    Asignarme el ticket
                  </button>
                </div>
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
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {detail.status === 'resuelto' ? (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  Resuelto: <b>{detail.resolution ?? 'Sin nota adicional.'}</b>
                </div>
              ) : (
                canManage && (
                  <>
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
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportPage;
