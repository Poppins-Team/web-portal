import React, { useEffect, useState } from 'react';
import { adminTicketRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { SupportTicket, TicketStatus } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatDateTime } from '@/utils/format';
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_BADGE,
  TICKET_STATUS_LABELS,
} from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const STATUS_OPTIONS: TicketStatus[] = ['abierto', 'en_proceso', 'respondido', 'resuelto'];

/**
 * A08 · Soporte e incidencias (/admin/soporte)
 * - Estados oficiales: abierto | en_proceso | respondido | resuelto (sin ESCALADO ni CERRADO).
 * - La prioridad es de solo lectura (fijada por el servidor).
 * - Sin solicitud de reembolso simulada (los reembolsos los gestiona `finanzas` en /admin/pagos).
 */
export const AdminSupportPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<'todos' | TicketStatus>('todos');
  const [selectedId, setSelectedId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminTicketRepo.list();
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

  const handleAssignMe = async () => {
    if (!actor || !selected) return;
    setSubmitting(true);
    try {
      await adminTicketRepo.assign(actor, selected.id);
      showToast(`Ticket ${selected.id} asignado a ${actor.name}.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !selected || !replyText.trim()) return;
    setSubmitting(true);
    try {
      await adminTicketRepo.reply(actor, selected.id, replyText);
      setReplyText('');
      showToast('Respuesta enviada.', 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async () => {
    if (!actor || !selected) return;
    if (!resolutionText.trim()) {
      showToast('Ingresa una nota de resolución.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await adminTicketRepo.resolve(actor, selected.id, resolutionText);
      setResolutionText('');
      showToast(`Ticket ${selected.id} marcado como resuelto.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        <div
          className={`fchip ${filter === 'todos' ? 'on' : ''}`}
          onClick={() => setFilter('todos')}
          role="button"
          tabIndex={0}
        >
          Todos · {tickets.length}
        </div>
        {STATUS_OPTIONS.map((st) => (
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
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tickets ({filtered.length})</div>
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
                <div className="nm">{t.id} · {t.subject}</div>
                <div className="proto-muted">
                  {t.customerName} · Prioridad {TICKET_PRIORITY_LABELS[t.priority]} · {t.assignee}
                </div>
              </div>
              <span className={`proto-badge ${TICKET_STATUS_BADGE[t.status]}`}>
                {TICKET_STATUS_LABELS[t.status]}
              </span>
            </div>
          ))}
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona un ticket.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{selected.id} · {selected.subject}</div>
                  <div className="proto-muted">
                    Prioridad (servidor): <b>{TICKET_PRIORITY_LABELS[selected.priority]}</b> · Asignado a:{' '}
                    <b>{selected.assignee}</b>
                  </div>
                </div>
                <span className={`proto-badge ${TICKET_STATUS_BADGE[selected.status]}`}>
                  {TICKET_STATUS_LABELS[selected.status]}
                </span>
              </div>

              {selected.status !== 'resuelto' && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="tbtn" disabled={submitting} onClick={handleAssignMe}>
                    Asignarme ticket
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: '#faf4f0',
                      border: '1px solid var(--line)',
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <b style={{ color: 'var(--wine)', fontSize: 11 }}>
                        {m.senderName} ({m.senderRole})
                      </b>
                      <span className="proto-muted" style={{ fontSize: 10.5 }}>
                        {formatDateTime(m.timestamp)}
                      </span>
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {selected.status !== 'resuelto' ? (
                <>
                  <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Responder al ticket…"
                      style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 12.5 }}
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
                      style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)', fontSize: 12.5 }}
                    />
                    <button className="tbtn" disabled={submitting} onClick={handleResolve}>
                      Marcar resuelto
                    </button>
                  </div>
                </>
              ) : (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  Resuelto: <b>{selected.resolutionNote || 'Sin nota adicional.'}</b>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportPage;
