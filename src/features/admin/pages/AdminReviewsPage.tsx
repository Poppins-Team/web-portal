import React, { useEffect, useState } from 'react';
import { adminReviewRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { AdminReview, ReviewModerationStatus } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const REVIEW_LABELS: Record<ReviewModerationStatus, string> = {
  visible: 'Visible',
  reportada: 'Reportada',
  oculta: 'Oculta',
};

const REVIEW_BADGE: Record<ReviewModerationStatus, string> = {
  visible: 'b-ok',
  reportada: 'b-warn',
  oculta: 'b-wine',
};

/**
 * A09 · Moderación de reseñas (/admin/resenas)
 * Estados OpenAPI: visible | reportada | oculta.
 * Moderar envía POST /admin/resenas/{id}/moderar { estado: 'visible' | 'oculta' }.
 */
export const AdminReviewsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [filter, setFilter] = useState<'todas' | ReviewModerationStatus>('todas');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setReviews(await adminReviewRepo.list());
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las reseñas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleModerate = async (review: AdminReview, estado: 'visible' | 'oculta') => {
    if (!actor) return;
    setSavingId(review.id);
    try {
      await adminReviewRepo.moderate(actor, review.id, estado);
      showToast(`Reseña ${review.id} actualizada a ${REVIEW_LABELS[estado]}.`, 'success');
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const filtered = reviews.filter((r) => (filter === 'todas' ? true : r.status === filter));

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(['todas', 'reportada', 'visible', 'oculta'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${filter === st ? 'on' : ''}`}
            onClick={() => setFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'todas'
              ? `Todas · ${reviews.length}`
              : `${REVIEW_LABELS[st]} · ${reviews.filter((r) => r.status === st).length}`}
          </div>
        ))}
      </div>

      <div className="proto-card" style={{ padding: '8px 10px' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Autor / Reserva</th>
              <th>Calificación</th>
              <th>Comentario</th>
              <th>Estado</th>
              <th>Moderación</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td><b>{r.companyName}</b></td>
                <td>
                  <div>{r.author}</div>
                  <div className="proto-muted" style={{ fontSize: 11 }}>{r.bookingId}</div>
                </td>
                <td><span className="proto-rating">{'★'.repeat(r.rating)}</span></td>
                <td style={{ maxWidth: 320 }}>
                  <div>{r.comment}</div>
                  {r.reportReason && (
                    <div className="proto-muted" style={{ fontSize: 11 }}>
                      Reporte: {r.reportReason}
                    </div>
                  )}
                </td>
                <td>
                  <span className={`proto-badge ${REVIEW_BADGE[r.status]}`}>
                    {REVIEW_LABELS[r.status]}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {r.status !== 'oculta' && (
                      <button
                        className="tbtn dg"
                        disabled={savingId === r.id}
                        onClick={() => handleModerate(r, 'oculta')}
                      >
                        Ocultar
                      </button>
                    )}
                    {r.status !== 'visible' && (
                      <button
                        className="tbtn pri"
                        disabled={savingId === r.id}
                        onClick={() => handleModerate(r, 'visible')}
                      >
                        Dejar visible
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminReviewsPage;
