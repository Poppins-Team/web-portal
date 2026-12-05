import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { companyTicketRepository } from '@/repositories';
import { CompanyTicket, TicketStatus, TicketType } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { showToast } from '@/utils/toast';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_BADGE,
  TICKET_STATUS_LABELS,
  TICKET_TYPE_LABELS,
} from '@/utils/metrics';

const TICKET_STATUSES: TicketStatus[] = ['abierto', 'en_proceso', 'respondido', 'resuelto'];
const TICKET_TYPES: TicketType[] = [
  'problema_servicio',
  'cobro_incorrecto',
  'cancelacion',
  'calidad',
  'otro',
];

/**
 * Bandeja de tickets de soporte de la empresa (/empresa/tickets).
 * Estados: abierto | en_proceso | respondido | resuelto.
 * La prioridad la asigna el servidor (no existe campo editable de prioridad).
 */
export const CompanyTicketsView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<CompanyTicket[]>([]);
  const [filter, setFilter] = useState<'todos' | TicketStatus>('todos');
  const [selectedId, setSelectedId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  // Drawer para crear ticket (sin campo de prioridad)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newType, setNewType] = useState<TicketType>('problema_servicio');
  const [newBookingId, setNewBookingId] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await companyTicketRepository.list();
      setTickets(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar los tickets.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = tickets.filter((t) => (filter === 'todos' ? true : t.status === filter));
  const selected = tickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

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
      await load();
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
    if (!selected || !replyText.trim()) return;
    setSending(true);
    try {
      const updated = await companyTicketRepository.reply(selected.id, replyText);
      setReplyText('');
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast('Mensaje enviado al hilo del ticket.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo enviar el mensaje.'), 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <div
          className={`fchip ${filter === 'todos' ? 'on' : ''}`}
          onClick={() => setFilter('todos')}
          role="button"
          tabIndex={0}
        >
          Todos · {tickets.length}
        </div>
        {TICKET_STATUSES.map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {TICKET_STATUS_LABELS[st]} · {tickets.filter((t) => t.status === st).length}
          </div>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <button className="tbtn pri" onClick={() => setDrawerOpen(true)}>
            + Nuevo ticket
          </button>
        </div>
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets de soporte ({filtered.length})</div>
          </div>
          {filtered.length === 0 ? (
            <p className="proto-muted" style={{ textAlign: 'center', padding: '28px 12px' }}>
              No hay tickets en este estado.
            </p>
          ) : (
            filtered.map((t) => (
              <div
                key={t.id}
                className="vitem"
                onClick={() => setSelectedId(t.id)}
                style={{
                  cursor: 'pointer',
                  borderColor: selected?.id === t.id ? 'var(--wine)' : undefined,
                  background: selected?.id === t.id ? '#fdf6f2' : '#fff',
                }}
              >
                <div className="info">
                  <div className="nm">
                    {t.id} · {TICKET_TYPE_LABELS[t.type]}
                  </div>
                  <div className="proto-muted">
                    {t.bookingId ? `Reserva ${t.bookingId} · ` : ''}
                    Prioridad: {TICKET_PRIORITY_LABELS[t.priority]}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[t.status]}`}>
                  {TICKET_STATUS_LABELS[t.status]}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un ticket para ver el detalle y responder.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {selected.id} · {TICKET_TYPE_LABELS[selected.type]}
                  </div>
                  <div className="proto-muted">
                    Prioridad asignada por sistema: <b>{TICKET_PRIORITY_LABELS[selected.priority]}</b>
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[selected.status]}`}>
                  {TICKET_STATUS_LABELS[selected.status]}
                </span>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: '#faf4f0',
                  border: '1px solid var(--line)',
                  fontSize: '12.5px',
                }}
              >
                <div style={{ marginBottom: selected.bookingId ? 6 : 0 }}>{selected.description}</div>
                {selected.bookingId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>
                      <b>Reserva asociada:</b>{' '}
                      <span style={{ fontFamily: 'monospace', color: 'var(--red)', fontWeight: 700 }}>
                        {selected.bookingId}
                      </span>
                    </span>
                    <button
                      className="tbtn"
                      onClick={() => navigate(`/empresa/reservas/${selected.bookingId}`)}
                    >
                      Ver reserva
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: m.senderRole === 'responsable' ? '#fdf6f2' : '#fff',
                      border: '1px solid var(--line)',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <b style={{ color: 'var(--wine)', fontSize: '11px' }}>
                        {m.senderName} ({m.senderRole})
                      </b>
                      <span className="proto-muted" style={{ fontSize: '10.5px' }}>
                        {formatDateTime(m.timestamp)}
                      </span>
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {selected.status === 'resuelto' ? (
                <div className="proto-muted" style={{ fontSize: '12px', textAlign: 'center', padding: '8px' }}>
                  Este ticket está resuelto y no admite nuevas respuestas.
                </div>
              ) : (
                <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escribe una respuesta para el equipo de soporte…"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--line)',
                      font: 'inherit',
                      fontSize: '12.5px',
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="tbtn pri" disabled={sending || !replyText.trim()}>
                      {sending ? 'Enviando…' : 'Enviar respuesta'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Crear ticket de soporte"
        description="La prioridad del ticket se calcula automáticamente en el servidor según el tipo de solicitud."
        footer={
          <>
            <button className="tbtn" onClick={() => setDrawerOpen(false)}>
              Cancelar
            </button>
            <button
              className="tbtn pri"
              onClick={handleCreateTicket}
              disabled={creating || !newDescription.trim()}
            >
              {creating ? 'Creando…' : 'Crear ticket'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Tipo de solicitud
            </label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TicketType)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            >
              {TICKET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TICKET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              ID de reserva (opcional)
            </label>
            <input
              type="text"
              value={newBookingId}
              onChange={(e) => setNewBookingId(e.target.value)}
              placeholder="Ej. POP-125 o UUID de reserva"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Descripción
            </label>
            <textarea
              rows={4}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Describe detalladamente el inconveniente o consulta…"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--line)',
                font: 'inherit',
                fontSize: '12.5px',
              }}
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default CompanyTicketsView;
