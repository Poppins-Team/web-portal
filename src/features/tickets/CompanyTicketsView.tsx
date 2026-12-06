import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { companyTicketRepository } from '@/repositories';
import type { CompanyTicket, Page, TicketStatus, TicketType } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { useRefresco } from '@/hooks/useRefresco';
import { showToast } from '@/utils/toast';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { useSoloLectura } from '@/store/authStore';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_BADGE,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
} from '@/utils/metrics';

const TICKET_STATUSES: TicketStatus[] = ['abierto', 'en_proceso', 'respondido', 'resuelto'];
const TICKET_TYPES: TicketType[] = ['problema_servicio', 'cobro_incorrecto', 'cancelacion', 'calidad', 'otro'];
const AUTOR: Record<string, string> = { hogar: 'Hogar', empresa: 'Tu empresa', soporte: 'Soporte Poppins' };

const campo: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1px solid var(--line)',
  font: 'inherit',
  fontSize: '12.5px',
};

/**
 * Bandeja de tickets de soporte de la empresa. La lista es paginada (25 por página); el filtro por
 * estado se aplica sobre la página cargada porque `GET /empresa/tickets` no filtra por estado.
 * El detalle (mensajes) se pide a `GET /empresa/tickets/{id}`. La prioridad la fija el servidor.
 */
export const CompanyTicketsView: React.FC = () => {
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [pagina, setPagina] = useState(1);
  const [data, setData] = useState<Page<CompanyTicket> | null>(null);
  const [filter, setFilter] = useState<'todos' | TicketStatus>('todos');
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<CompanyTicket | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newType, setNewType] = useState<TicketType>('problema_servicio');
  const [newBookingId, setNewBookingId] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const loadList = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setLoading(true);
        setError(null);
        const res = await companyTicketRepository.list({ pagina, limite: TAMANO_PAGINA });
        setData(res);
        setSelectedId((actual) => actual || res.items[0]?.id || '');
      } catch (err) {
        if (!silencioso) setError(err);
      } finally {
        if (!silencioso) setLoading(false);
      }
    },
    [pagina],
  );

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      setDetailError(null);
      setDetail(await companyTicketRepository.getById(id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  useRefresco(() => {
    void loadList(true);
    void loadDetail(selectedId);
  });

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescription.trim()) return;
    setCreating(true);
    try {
      const created = await companyTicketRepository.create({
        tipo: newType,
        descripcion: newDescription,
        idReserva: newBookingId.trim() || undefined,
      });
      setDrawerOpen(false);
      setNewDescription('');
      setNewBookingId('');
      setNewType('problema_servicio');
      setPagina(1);
      await loadList();
      setSelectedId(created.id);
      showToast('Ticket de soporte creado correctamente.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo crear el ticket.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    setSending(true);
    try {
      const updated = await companyTicketRepository.reply(detail.id, replyText);
      setReplyText('');
      setDetail(updated);
      void loadList(true);
      showToast('Mensaje enviado al hilo del ticket.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar el mensaje.'), 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={5} />;
  if (error || !data) return <ErrorDetalle error={error} entidad="Tickets" onRetry={() => loadList()} />;

  const filtered = data.items.filter((t) => (filter === 'todos' ? true : t.status === filter));

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <div className={`fchip ${filter === 'todos' ? 'on' : ''}`} onClick={() => setFilter('todos')} role="button" tabIndex={0}>
          Todos
        </div>
        {TICKET_STATUSES.map((st) => (
          <div key={st} className={`fchip ${filter === st ? 'on' : ''}`} onClick={() => setFilter(st)} role="button" tabIndex={0}>
            {TICKET_STATUS_LABELS[st]}
          </div>
        ))}
        {!soloLectura && (
          <div style={{ marginLeft: 'auto' }}>
            <button className="tbtn pri" onClick={() => setDrawerOpen(true)}>
              + Nuevo ticket
            </button>
          </div>
        )}
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets de soporte ({data.total})</div>
          </div>
          {filtered.length === 0 ? (
            <p className="proto-muted" style={{ textAlign: 'center', padding: '28px 12px' }}>
              {data.total === 0 ? 'Aún no tienes tickets de soporte.' : 'No hay tickets en este estado en esta página.'}
            </p>
          ) : (
            filtered.map((t) => (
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
                    Prioridad: {TICKET_PRIORITY_LABELS[t.priority]} · {formatDateTime(t.updatedAt)}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[t.status]}`}>{TICKET_STATUS_LABELS[t.status]}</span>
              </div>
            ))
          )}
          <Paginador pagina={data.page} limite={data.limit} total={data.total} onCambiar={setPagina} disabled={loading} />
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {detailError ? (
            <ErrorDetalle error={detailError} entidad="Ticket" onRetry={() => loadDetail(selectedId)} />
          ) : !detail ? (
            <p className="proto-muted">Selecciona un ticket para ver el detalle y responder.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {detail.code} · {TICKET_TYPE_LABELS[detail.type]}
                  </div>
                  <div className="proto-muted">
                    Prioridad asignada por el sistema: <b>{TICKET_PRIORITY_LABELS[detail.priority]}</b>
                    {detail.slaDueAt ? ` · Respuesta antes de ${formatDateTime(detail.slaDueAt)}` : ''}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[detail.status]}`}>{TICKET_STATUS_LABELS[detail.status]}</span>
              </div>

              {detail.bookingId && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
                  <span>
                    <b>Reserva asociada</b>
                  </span>
                  <button className="tbtn" onClick={() => navigate(`/empresa/reservas/${detail.bookingId}`)}>
                    Ver reserva
                  </button>
                </div>
              )}

              {detail.resolution && (
                <div style={{ padding: '10px 12px', borderRadius: 10, background: '#f0f8f3', border: '1px solid var(--line)', fontSize: '12.5px' }}>
                  <b>Resolución:</b> {detail.resolution}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: m.author === 'empresa' ? '#fdf6f2' : '#fff',
                      border: '1px solid var(--line)',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <b style={{ color: 'var(--wine)', fontSize: '11px' }}>{AUTOR[m.author] ?? m.author}</b>
                      <span className="proto-muted" style={{ fontSize: '10.5px' }}>
                        {formatDateTime(m.timestamp)}
                      </span>
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {detail.status === 'resuelto' ? (
                <div className="proto-muted" style={{ fontSize: '12px', textAlign: 'center', padding: '8px' }}>
                  Este ticket está resuelto y no admite nuevas respuestas.
                </div>
              ) : (
                !soloLectura && (
                  <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Escribe una respuesta para el equipo de soporte…"
                      style={campo}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="tbtn pri" disabled={sending || !replyText.trim()}>
                        {sending ? 'Enviando…' : 'Enviar respuesta'}
                      </button>
                    </div>
                  </form>
                )
              )}
            </div>
          )}
        </div>
      </div>

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Crear ticket de soporte"
        description="La prioridad del ticket se calcula en el servidor según el tipo de solicitud."
        footer={
          <>
            <button className="tbtn" onClick={() => setDrawerOpen(false)}>
              Cancelar
            </button>
            <button className="tbtn pri" onClick={handleCreateTicket} disabled={creating || !newDescription.trim()}>
              {creating ? 'Creando…' : 'Crear ticket'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Tipo de solicitud</label>
            <select value={newType} onChange={(e) => setNewType(e.target.value as TicketType)} style={campo}>
              {TICKET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TICKET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              ID de la reserva (opcional)
            </label>
            <input
              type="text"
              value={newBookingId}
              onChange={(e) => setNewBookingId(e.target.value)}
              placeholder="Identificador de la reserva (UUID)"
              style={campo}
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Descripción</label>
            <textarea
              rows={4}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Describe el inconveniente o consulta…"
              required
              style={campo}
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default CompanyTicketsView;
