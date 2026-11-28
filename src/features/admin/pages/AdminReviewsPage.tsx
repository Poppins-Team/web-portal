import React, { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { showToast } from '@/utils/toast';
import { formatDateShort } from '@/utils/format';
import { adminReviewRepo } from '../services';
import { AdminReview, ReviewModerationStatus } from '../types';
import { useAdminAuthStore } from '../store';

const REV_BADGE: Record<ReviewModerationStatus, string> = {
  PUBLICADA: 'b-ok',
  REPORTADA: 'b-warn',
  OCULTA: 'b-wine',
};

/**
 * A09 · Moderación de reseñas (/admin/resenas)
 * Estados PUBLICADA / REPORTADA / OCULTA.
 * Ocultar conserva el comentario, recalcula promedio visible y agrega evento de auditoría.
 */
export const AdminReviewsPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [filter, setFilter] = useState<'TODAS' | ReviewModerationStatus>('TODAS');
  const [selected, setSelected] = useState<AdminReview | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setReviews(await adminReviewRepo.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleReviews = useMemo(() => reviews.filter((r) => r.status !== 'OCULTA'), [reviews]);
  const visibleAvg = visibleReviews.length
    ? (visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length).toFixed(2)
    : '0.00';

  const filtered = reviews.filter((r) => (filter === 'TODAS' ? true : r.status === filter));

  const handleModerate = async (nextStatus: 'PUBLICADA' | 'OCULTA') => {
    if (!admin || !selected) return;
    if (!reason.trim()) {
      showToast('Debes ingresar un motivo de moderación.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const updated = await adminReviewRepo.moderate(admin, selected.id, nextStatus, reason);
      setReviews(await adminReviewRepo.list());
      setSelected(updated);
      setReason('');
      showToast(
        nextStatus === 'OCULTA'
          ? 'Reseña ocultada, promedio visible recalculado y auditoría registrada.'
          : 'Reseña restaurada a PUBLICADA y auditoría registrada.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al moderar reseña.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '16px' }}>
        <div className="kpi c1">
          <div className="lb">Promedio visible</div>
          <div className="vl">{visibleAvg} ★</div>
          <div className="dl">Calculado solo sobre reseñas visibles</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Reseñas reportadas</div>
          <div className="vl">{reviews.filter((r) => r.status === 'REPORTADA').length}</div>
          <div className="dl">Pendientes de revisión</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Reseñas ocultas</div>
          <div className="vl">{reviews.filter((r) => r.status === 'OCULTA').length}</div>
          <div className="dl">Comentarios conservados en auditoría</div>
        </div>
      </div>

      <div className="filterbar">
        {(['TODAS', 'REPORTADA', 'PUBLICADA', 'OCULTA'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'TODAS' ? `Todas · ${reviews.length}` : st}
          </div>
        ))}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Autor</th>
              <th>Reserva</th>
              <th>Puntuación</th>
              <th>Comentario</th>
              <th>Estado</th>
              <th style={{ textAlign: 'right' }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                className="clickable"
                onClick={() => {
                  setSelected(r);
                  setReason('');
                }}
              >
                <td style={{ fontWeight: 600 }}>{r.companyName}</td>
                <td>{r.author}</td>
                <td>
                  <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{r.bookingId}</b>
                </td>
                <td className="proto-rating">{r.rating} / 5 ★</td>
                <td className="proto-muted" style={{ maxWidth: '300px' }}>
                  {r.comment}
                </td>
                <td>
                  <span className={`proto-badge ${REV_BADGE[r.status]}`}>{r.status}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    className="tbtn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(r);
                      setReason('');
                    }}
                  >
                    Moderar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Drawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Moderación · ${selected.id}` : 'Moderación de reseña'}
        description="Solo las reservas COMPLETADAS admiten reseña. Ocultar no borra el comentario original."
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span className={`proto-badge ${REV_BADGE[selected.status]}`}>{selected.status}</span>
              <span className="proto-rating">{selected.rating} / 5 ★</span>
              <span className="proto-muted">· {formatDateShort(selected.date)}</span>
            </div>

            <div className="proto-card" style={{ padding: '14px', fontSize: '12.5px', lineHeight: 1.6 }}>
              <div><b>Empresa:</b> {selected.companyName}</div>
              <div><b>Autor abreviado:</b> {selected.author}</div>
              <div><b>Reserva fuente:</b> {selected.bookingId}</div>
              <p style={{ marginTop: '8px', fontStyle: 'italic' }}>"{selected.comment}"</p>
              {selected.reportReason && (
                <div className="proto-muted" style={{ marginTop: '6px' }}>
                  <b>Motivo del reporte:</b> {selected.reportReason}
                </div>
              )}
              {selected.moderationReason && (
                <div className="proto-muted" style={{ marginTop: '6px' }}>
                  <b>Última moderación:</b> {selected.moderationReason}
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Motivo de moderación (obligatorio)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Justifica por qué se oculta o restaura la reseña…"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--line)',
                  font: 'inherit',
                  fontSize: '12px',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {selected.status !== 'OCULTA' && (
                <button
                  className="tbtn dg"
                  disabled={saving}
                  onClick={() => handleModerate('OCULTA')}
                >
                  Ocultar reseña
                </button>
              )}
              {selected.status !== 'PUBLICADA' && (
                <button
                  className="tbtn pri"
                  disabled={saving}
                  onClick={() => handleModerate('PUBLICADA')}
                >
                  Restaurar a PUBLICADA
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default AdminReviewsPage;
