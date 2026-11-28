import React, { useEffect, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { showToast } from '@/utils/toast';
import { formatDateTime } from '@/utils/format';
import { adminTicketRepo } from '../services';
import { SupportTicket, TicketPriority, TicketStatus } from '../types';
import { useAdminAuthStore } from '../store';

const TICKET_BADGE: Record<TicketStatus, string> = {
  ABIERTO: 'b-warn',
  EN_ATENCION: 'b-tang',
  ESCALADO: 'b-wine',
  RESUELTO: 'b-ok',
  CERRADO: 'b-gray',
};

/**
 * A08 · Soporte e incidencias (/admin/soporte)
 * Flujo ABIERTO -> EN_ATENCION -> RESUELTO -> CERRADO + rama ESCALADO.
 * Incluye hilo de mensajes y solicitud de reembolso demo (sin dinero real).
 */
export const AdminSupportPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<'TODOS' | TicketStatus>('TODOS');
  const [selectedId, setSelectedId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminTicketRepo.list();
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

  const refreshAndSelect = async (id: string) => {
    const list = await adminTicketRepo.list();
    setTickets(list);
    setSelectedId(id);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admin || !selected || !replyText.trim()) return;
    setBusy(true);
    try {
      await adminTicketRepo.reply(admin, selected.id, replyText);
      setReplyText('');
      await refreshAndSelect(selected.id);
      showToast('Respuesta agregada al hilo del ticket.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al responder.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status: TicketStatus) => {
    if (!admin || !selected) return;
    setBusy(true);
    try {
      await adminTicketRepo.updateTicket(admin, selected.id, {
        status,
        resolutionNote: resolutionText || undefined,
      });
      setResolutionText('');
      await refreshAndSelect(selected.id);
      showToast(`Ticket ${selected.id} actualizado a ${status}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo cambiar el estado.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handlePriority = async (priority: TicketPriority) => {
    if (!admin || !selected) return;
    await adminTicketRepo.updateTicket(admin, selected.id, { priority });
    await refreshAndSelect(selected.id);
    showToast(`Prioridad cambiada a ${priority}.`, 'info');
  };

  const handleRefundDemo = async () => {
    if (!admin || !selected) return;
    if (!refundReason.trim()) {
      showToast('Indica el motivo de la solicitud de reembolso demo.', 'warning');
      return;
    }
    setBusy(true);
    try {
      await adminTicketRepo.registerRefundDemo(admin, selected.id, refundReason);
      setRefundReason('');
      await refreshAndSelect(selected.id);
      showToast('Solicitud de reembolso registrada en modo SIMULACIÓN (sin dinero real).', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al registrar solicitud.', 'error');
    } finally {
      setBusy(false);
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
        {/* Bandeja + Hilo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Bandeja de tickets ({filtered.length})</div>
            </div>
            {filtered.map((t) => (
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
            ))}
          </div>

          {selected && (
            <div className="proto-card">
              <div className="cardhead">
                <div className="t">
                  Hilo · {selected.id} ({selected.category})
                </div>
                <span className="proto-muted">Reserva {selected.bookingId}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: m.senderRole === 'CLIENTE' ? '#faf4f0' : '#fff',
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

              <form onSubmit={handleReply} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Responder en el hilo del ticket…"
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--line)',
                    font: 'inherit',
                    fontSize: '12.5px',
                  }}
                />
                <button type="submit" className="tbtn pri" disabled={busy}>
                  Enviar
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Panel lateral de gestión */}
        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un ticket para gestionarlo.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div className="t">Gestión del caso</div>
                <span className={`proto-badge ${TICKET_BADGE[selected.status]}`}>{selected.status}</span>
              </div>

              <div style={{ fontSize: '12.5px', lineHeight: 1.7 }}>
                <div><b>Responsable:</b> {selected.assignee}</div>
                <div><b>Cliente:</b> {selected.customerName}</div>
                <div><b>Empresa:</b> {selected.companyName}</div>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Prioridad
                </label>
                <select
                  className="fselect"
                  style={{ width: '100%' }}
                  value={selected.priority}
                  onChange={(e) => handlePriority(e.target.value as TicketPriority)}
                >
                  <option value="BAJA">BAJA</option>
                  <option value="MEDIA">MEDIA</option>
                  <option value="ALTA">ALTA</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Nota de resolución (requerida para resolver/cerrar)
                </label>
                <textarea
                  rows={2}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Describe la solución acordada…"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--line)',
                    font: 'inherit',
                    fontSize: '12px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selected.status !== 'ESCALADO' && selected.status !== 'CERRADO' && (
                  <button className="tbtn dg" disabled={busy} onClick={() => handleStatus('ESCALADO')}>
                    Escalar caso
                  </button>
                )}
                {selected.status !== 'RESUELTO' && selected.status !== 'CERRADO' && (
                  <button className="tbtn pri" disabled={busy} onClick={() => handleStatus('RESUELTO')}>
                    Registrar resolución
                  </button>
                )}
                {selected.status === 'RESUELTO' && (
                  <button className="tbtn" disabled={busy} onClick={() => handleStatus('CERRADO')}>
                    Cerrar ticket
                  </button>
                )}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--line)',
                  paddingTop: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '12.5px', color: 'var(--wine)' }}>
                  Solicitud de reembolso (SIMULACIÓN)
                </div>
                <p className="proto-muted" style={{ fontSize: '11px' }}>
                  Política de reembolso pendiente de aprobación. Esta acción solo deja constancia demo y no procesa dinero real.
                </p>
                {selected.refundDemo ? (
                  <div className="proto-badge b-warn">
                    Trámite {selected.refundDemo.id} · {selected.refundDemo.reason}
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Motivo de la solicitud demo…"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '10px',
                        border: '1px solid var(--line)',
                        font: 'inherit',
                        fontSize: '12px',
                      }}
                    />
                    <button className="tbtn" disabled={busy} onClick={handleRefundDemo}>
                      Registrar solicitud de reembolso demo
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportPage;
