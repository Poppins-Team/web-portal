import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { companyRepository } from '@/repositories';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';
import { formatDateTime } from '@/utils/format';
import { adminTicketRepo } from '@/features/admin/services';
import { SupportTicket, TicketStatus } from '@/features/admin/types';

const TICKET_BADGE: Record<TicketStatus, string> = {
  ABIERTO: 'b-warn',
  EN_ATENCION: 'b-tang',
  ESCALADO: 'b-wine',
  RESUELTO: 'b-ok',
  CERRADO: 'b-gray',
};

/**
 * Bandeja de tickets de la empresa (/empresa/tickets).
 * La empresa consulta y responde únicamente los tickets asociados a sus propias reservas.
 */
export const CompanyTicketsView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [companyName, setCompanyName] = useState('Hogar Claro (demo)');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<'TODOS' | TicketStatus>('TODOS');
  const [selectedId, setSelectedId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const profile = await companyRepository.getProfile();
      const name = profile.commercialName || 'Hogar Claro (demo)';
      setCompanyName(name);
      const list = await adminTicketRepo.listByCompany(name);
      setTickets(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = tickets.filter((t) => (filter === 'TODOS' ? true : t.status === filter));
  const selected = tickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    try {
      await adminTicketRepo.replyAsCompany(companyName, selected.id, replyText);
      setReplyText('');
      const updated = await adminTicketRepo.listByCompany(companyName);
      setTickets(updated);
      setSelectedId(selected.id);
      showToast('Respuesta enviada al hilo del ticket.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo enviar la respuesta.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(['TODOS', 'ABIERTO', 'EN_ATENCION', 'ESCALADO', 'RESUELTO', 'CERRADO'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'TODOS' ? `Todos · ${tickets.length}` : st}
          </div>
        ))}
      </div>

      <div className="proto-grid2">
        {/* Listado de tickets de la empresa */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets de mis reservas ({filtered.length})</div>
            <span className="proto-muted">{companyName}</span>
          </div>
          {filtered.length === 0 ? (
            <p className="proto-muted" style={{ textAlign: 'center', padding: '28px 12px' }}>
              No hay tickets en este estado para tus reservas.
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
                    {t.id} · {t.subject}
                  </div>
                  <div className="proto-muted">
                    {t.customerName} · Reserva {t.bookingId} · Prioridad {t.priority}
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_BADGE[t.status]}`}>{t.status}</span>
              </div>
            ))
          )}
        </div>

        {/* Detalle e hilo para responder */}
        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un ticket para ver el detalle y responder.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {selected.id} · {selected.category}
                  </div>
                  <div className="proto-muted">{selected.subject}</div>
                </div>
                <span className={`proto-badge ${TICKET_BADGE[selected.status]}`}>{selected.status}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: '#faf4f0',
                  border: '1px solid var(--line)',
                  fontSize: '12px',
                }}
              >
                <div>
                  <b>Cliente:</b> {selected.customerName} · <b>Reserva:</b>{' '}
                  <span style={{ fontFamily: 'monospace', color: 'var(--red)', fontWeight: 700 }}>
                    {selected.bookingId}
                  </span>
                </div>
                <button
                  className="tbtn"
                  onClick={() => navigate(`/empresa/reservas/${selected.bookingId}`)}
                >
                  Ver reserva
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: m.senderRole === 'EMPRESA' ? '#fdf6f2' : m.senderRole === 'CLIENTE' ? '#faf4f0' : '#fff',
                      border: '1px solid var(--line)',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <b style={{ color: 'var(--wine)', fontSize: '11px' }}>
                        {m.senderRole} · {m.senderName}
                      </b>
                      <span className="proto-muted" style={{ fontSize: '10.5px' }}>
                        {formatDateTime(m.timestamp)}
                      </span>
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {selected.status === 'CERRADO' ? (
                <div className="proto-muted" style={{ fontSize: '12px', textAlign: 'center', padding: '8px' }}>
                  Este ticket está cerrado y no admite nuevas respuestas.
                </div>
              ) : (
                <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escribe una respuesta para el cliente y el equipo de soporte…"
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
                      {sending ? 'Enviando…' : 'Responder ticket'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyTicketsView;
